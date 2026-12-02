package net.beeprojects.devices.core

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant

private class TimeTrackingTestStore : BeeDeviceSessionStorage {
    override fun save(serializedSession: String) {}
    override fun read(): String? = null
    override fun clear() {}
}

private class TimeTrackingNoopTransport : BeeCoreTransport {
    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject = JSONObject()
}

class BeeTimeTrackingCoordinatorTest {

    @Test fun operationIdIsReusedOnlyForRetryingTheSameAction() {
        assertEquals(
            "same-operation",
            resolveTimeTrackingOperationId("in", "in", "same-operation", "new-operation")
        )
        assertEquals(
            "new-operation",
            resolveTimeTrackingOperationId("out", "in", "same-operation", "new-operation")
        )
        assertEquals(
            "new-operation",
            resolveTimeTrackingOperationId("in", "in", "", "new-operation")
        )
    }

    @Test fun onlyKnownOpenStatusesAreShownAsActive() {
        val events = emptyList<BeeTimeTrackingEvent>()
        assertFalse(BeeTimeTrackingSession("s1", "closed", "2026-12-02T08:00:00Z", null, events).isActive)
        assertFalse(BeeTimeTrackingSession("s2", "active", "2026-12-02T08:00:00Z", "2026-12-02T09:00:00Z", events).isActive)
        assertFalse(BeeTimeTrackingSession("s3", "completed", "2026-12-02T08:00:00Z", null, events).isActive)
        assertFalse(BeeTimeTrackingSession("s4", "pending", "2026-12-02T08:00:00Z", null, events).isActive)
        assertFalse(BeeTimeTrackingSession("s5", "unknown", "2026-12-02T08:00:00Z", null, events).isActive)
        assertTrue(BeeTimeTrackingSession("s6", "working", "2026-12-02T08:00:00Z", null, events).isActive)
        assertTrue(BeeTimeTrackingSession("s7", "on_break", "2026-12-02T08:00:00Z", null, events).isActive)
    }
    @Test fun closedSessionWithoutEndUsesConfirmedClockOutAndNeverCurrentTime() {
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        try {
            val transport = TimeTrackingNoopTransport()
            val device = BeeDeviceCoordinator(
                BeeDeviceSessionManager(
                    BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
                    transport,
                    TimeTrackingTestStore()
                ),
                transport,
                scope
            )
            val coordinator = BeeTimeTrackingCoordinator(device)
            val now = Instant.parse("2026-12-02T12:00:00Z").toEpochMilli()
            val closedWithEvent = BeeTimeTrackingSession(
                id = "closed-with-clock-out",
                status = "completed",
                startedAt = "2026-12-02T08:00:00Z",
                endedAt = null,
                events = listOf(
                    BeeTimeTrackingEvent("clock_out", "2026-12-02T09:00:00Z"),
                    BeeTimeTrackingEvent("clock_out", "2026-12-02T08:45:00Z")
                )
            )
            val closedWithoutEvent = closedWithEvent.copy(
                id = "closed-without-clock-out",
                events = emptyList()
            )

            assertEquals("01 h 00 min", coordinator.workedTime(closedWithEvent, now))
            assertEquals("00 h 00 min", coordinator.workedTime(closedWithoutEvent, now))
        } finally {
            scope.cancel()
        }
    }

    @Test fun malformedClosedSessionEndDoesNotCountUntilCurrentTime() {
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        try {
            val transport = TimeTrackingNoopTransport()
            val device = BeeDeviceCoordinator(
                BeeDeviceSessionManager(
                    BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
                    transport,
                    TimeTrackingTestStore()
                ),
                transport,
                scope
            )
            val coordinator = BeeTimeTrackingCoordinator(device)
            val session = BeeTimeTrackingSession(
                id = "session-invalid-end",
                status = "closed",
                startedAt = "2026-12-02T08:00:00Z",
                endedAt = "not-a-date",
                events = emptyList()
            )
            assertEquals(
                "00 h 00 min",
                coordinator.workedTime(session, Instant.parse("2026-12-02T10:00:00Z").toEpochMilli())
            )
        } finally {
            scope.cancel()
        }
    }

    @Test fun breakEventsOutsideSessionAndDuplicateStartsCannotInflatePausedTime() {
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        try {
            val transport = TimeTrackingNoopTransport()
            val device = BeeDeviceCoordinator(
                BeeDeviceSessionManager(
                    BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
                    transport,
                    TimeTrackingTestStore()
                ),
                transport,
                scope
            )
            val coordinator = BeeTimeTrackingCoordinator(device)
            val session = BeeTimeTrackingSession(
                id = "session-break-boundaries",
                status = "closed",
                startedAt = "2026-12-02T08:00:00Z",
                endedAt = "2026-12-02T10:00:00Z",
                events = listOf(
                    BeeTimeTrackingEvent("break_start", "2026-12-02T07:30:00Z"),
                    BeeTimeTrackingEvent("break_end", "2026-12-02T08:30:00Z"),
                    BeeTimeTrackingEvent("break_start", "2026-12-02T09:00:00Z"),
                    BeeTimeTrackingEvent("break_start", "2026-12-02T09:10:00Z"),
                    BeeTimeTrackingEvent("break_end", "2026-12-02T09:30:00Z"),
                    BeeTimeTrackingEvent("break_end", "2026-12-02T09:40:00Z"),
                    BeeTimeTrackingEvent("break_start", "2026-12-02T10:30:00Z")
                )
            )
            assertEquals(
                "01 h 30 min",
                coordinator.workedTime(session, Instant.parse("2026-12-02T10:00:00Z").toEpochMilli())
            )
        } finally {
            scope.cancel()
        }
    }

    @Test fun workedTimeSubtractsConfirmedBreakIntervals() {
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        try {
            val transport = TimeTrackingNoopTransport()
            val device = BeeDeviceCoordinator(
                BeeDeviceSessionManager(
                    BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
                    transport,
                    TimeTrackingTestStore()
                ),
                transport,
                scope
            )
            val coordinator = BeeTimeTrackingCoordinator(device)
            val session = BeeTimeTrackingSession(
                id = "session-1",
                status = "closed",
                startedAt = "2026-12-02T08:00:00Z",
                endedAt = "2026-12-02T10:00:00Z",
                events = listOf(
                    BeeTimeTrackingEvent("clock_in", "2026-12-02T08:00:00Z"),
                    BeeTimeTrackingEvent("break_start", "2026-12-02T09:00:00Z"),
                    BeeTimeTrackingEvent("break_end", "2026-12-02T09:30:00Z"),
                    BeeTimeTrackingEvent("clock_out", "2026-12-02T10:00:00Z")
                )
            )
            assertEquals(
                "01 h 30 min",
                coordinator.workedTime(session, Instant.parse("2026-12-02T10:00:00Z").toEpochMilli())
            )
        } finally {
            scope.cancel()
        }
    }
}

# Connection pages architecture

This structure establishes independent page components for the three device onboarding screens while keeping device-session and API orchestration in the application layer.

## Pages

- `connection/connection-page`: unpaired device / Connection.
- `connection/synchronization-page`: credentials, API endpoint and QR synchronization.
- `connection/waiting-confirmation-page`: request submitted, waiting for Bee Core authorization.

Each page owns an Angular component TypeScript file, an HTML template and a component stylesheet. Page components expose inputs and outputs; they do not own ConnectedDevicesClient, session state or API orchestration.

## Shared layout

- `connection/shared/connection-header`: target shared header for the three onboarding pages.
- `shared/layout/header-base`: shared dimensions and three composition areas (leading, main and trailing).
- `shared/layout/app-header`: application header with different content but the same base geometry.
- `shared/layout/app-footer`: reusable footer for application pages. It is not part of the three onboarding pages.

## Template responsibility

Bee Horizon and Bee Compact select the page and supply template-specific presentation. They must not duplicate page markup or page behavior. Template styles continue to own the visual skin and responsive composition; page component styles own the page component's structural host rules.

## Migration status

### Connection — migrated

- The duplicated unpaired-screen markup has been moved out of both template components into `connection-page.component.html`.
- `ConnectionPageComponent` exposes the existing busy state and emits the existing pairing and support actions.
- Both Bee Horizon and Bee Compact render the same `bee-connection-page` component.
- The existing `BeeConnectionScreenComponent`, its header/action behavior, card components, CSS classes and template-specific styling remain in use. The pairing dialog and its API/QR event wiring remain in the template/application flow.
- `AppComponent` remains responsible for pairing state and API/session orchestration.

### Synchronization — migrated

- The former inline pairing dialog markup has been moved into `synchronization-page.component.html`.
- Its own TypeScript file owns only the local API-field editing state; API configuration, QR scanning, pairing and session orchestration remain in `AppComponent`.
- The page emits the existing device-name, API URL, commit, scan, help and close events.
- Both Bee Horizon and Bee Compact mount the same `bee-synchronization-page` component.
- The two white cards reuse the existing `connection-card`, `connection-card--main` and `connection-card--media` styles. Their flex distribution is 4:1 (four fifths for the form/text card and one fifth for the image card).
- The existing image asset `assets/phone-bee-signal.webp`, header close action, form fields, HTTPS indicator, QR CTA and error message are retained.

### Waiting Confirmation — pending

Its page files currently establish the target structure only. The existing runtime component and behavior have not yet been migrated.

## Stylesheets

The project keeps `src/styles.css` as its single global stylesheet. Page component styles are encapsulated by Angular. Template styles remain responsible for template-specific presentation; shared legacy connection-flow selectors are retained until their ownership can be migrated without changing the existing screens.

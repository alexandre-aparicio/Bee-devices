# Connection pages architecture

This structure establishes the physical boundaries for the three device onboarding pages.

## Pages

- `connection/connection-page`: unpaired device / Connection.
- `connection/synchronization-page`: credentials, API endpoint and QR synchronization.
- `connection/waiting-confirmation-page`: request submitted, waiting for Bee Core authorization.

Each page owns an Angular component TypeScript file, an HTML template and an encapsulated stylesheet. Page components are presentational; API/session orchestration remains in the application layer.

## Shared layout

- `connection/shared/connection-header`: header content for the three onboarding pages.
- `shared/layout/header-base`: shared dimensions and three composition areas (leading, main and trailing).
- `shared/layout/app-header`: application header with different content but the same base geometry.
- `shared/layout/app-footer`: reusable footer for application pages. It is not part of the three onboarding pages.

## Templates

Templates will compose these shared pages and provide template-specific classes, design tokens and layout. The projected page content is the composition boundary: templates can arrange content without duplicating page behavior or markup.

## Migration status

This commit creates the target structure only. Existing screens and runtime wiring are intentionally left unchanged. The next step is to move the existing markup and styles into these components, connect the templates through composition slots, and remove the old duplicated markup after validating both templates.

The project keeps `src/styles.css` as its single global stylesheet. Component styles remain encapsulated; template styles remain responsible for template-specific presentation.

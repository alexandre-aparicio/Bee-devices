import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";
import { bootstrapApplication } from "@angular/platform-browser";
import { AppComponent } from "./app/app.component";

bootstrapApplication(AppComponent, {
  providers: [provideAnimationsAsync()]
}).catch(error => console.error("Bee Devices bootstrap failed", error));

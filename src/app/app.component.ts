import { Component } from "@angular/core";
import { AbcRentalFooterComponent } from "./shared/abc-rental-footer/abc-rental-footer.component";
import { ScheduleCardComponent } from "./component/schedule-card/schedule-card.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [ScheduleCardComponent, AbcRentalFooterComponent],
  templateUrl: "./app.component.html",
  styleUrls: ["./app.component.scss"],
})
export class AppComponent {}

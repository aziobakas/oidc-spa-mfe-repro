import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  template: '<p>Angular Remote (standalone mode)</p>',
})
class AppComponent {}

bootstrapApplication(AppComponent).catch((err) => console.error(err));

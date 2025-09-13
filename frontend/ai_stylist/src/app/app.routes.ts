import { Routes } from '@angular/router';
import { LandingPage } from './components/landing-page/landing-page';
import { Homepage } from './components/homepage/homepage';
import { ActivateAccount } from './components/activate-account/activate-account';
import { ForgotPassword } from './components/forgot-password/forgot-password';
import { ResetPassword } from './components/reset-password/reset-password';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
    {path:"", component:LandingPage},
    {
        path:"home", 
        component:Homepage,
        canActivate: [AuthGuard]  // Protect the home page
    },
    {path:"validate", component:ActivateAccount},
    {path:"reset-password", component:ForgotPassword},
    {path:"renew-password", component:ResetPassword},
    {path:"login", redirectTo:"", pathMatch:"full"} // Redirect login to landing page
];

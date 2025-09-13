import { HttpInterceptorFn } from '@angular/common/http';

export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  // Clone the request and add withCredentials: true
  const credentialsReq = req.clone({
    setHeaders: {},
    withCredentials: true
  });

  return next(credentialsReq);
};
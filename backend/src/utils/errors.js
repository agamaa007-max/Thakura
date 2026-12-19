export class AppError extends Error {
  constructor(status, code, message, details = undefined, setupGuide = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.setupGuide = setupGuide;
  }
}

export const notConfiguredError = (serviceName, envVars, docPath = 'docs/SUPABASE_SETUP.md') =>
  new AppError(
    503,
    'SERVICE_NOT_CONFIGURED',
    `${serviceName} is not configured yet. Supply ${envVars.join(', ')} in backend/.env to enable this feature.`,
    { service: serviceName, requiredEnv: envVars },
    docPath
  );

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

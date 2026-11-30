export { isBiometricSupported, useBiometricSupport } from './support'
export {
  type BiometricDevice,
  BiometricError,
  type BiometricErrorKind,
  listBiometricDevices,
  registerBiometric,
  removeBiometricDevice,
  startBiometricLogin,
} from './webauthn-client'

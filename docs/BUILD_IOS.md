# Instalar la app en un iPhone (build local)

No hay `eas.json` todavía, así que la ruta para tener la app instalada en el teléfono es un build
local con Xcode y una cuenta de Apple gratuita. El build caduca a los ~7 días y hay que reinstalarlo
mientras no exista una cuenta de Apple Developer de pago o un proyecto EAS.

## Requisitos

- macOS con Xcode instalado (`xcode-select -p` debe apuntar a Xcode).
- iPhone conectado por cable y desbloqueado, con "Confiar en este ordenador" aceptado.
- Sesión de Apple ID en Xcode → Settings → Accounts (basta una cuenta gratuita).

## Pasos

```bash
npm install                       # aplica también el parche de expo-modules-jsi
npx expo run:ios --device         # compila, firma e instala en el iPhone
```

La primera vez Expo pregunta el *bundle identifier* (aquí queda `com.cer-za.agua-mc`, ya guardado en
`app.json`) y Xcode pide elegir el *Team* de firma.

En el iPhone, después de instalar:

1. **Modo de desarrollador**: Ajustes → Privacidad y seguridad → Modo de desarrollador → activar y
   reiniciar. iOS lo pide para cualquier build que no venga de la App Store.
2. **Confiar en el desarrollador**: Ajustes → General → VPN y gestión de dispositivos → tocar el
   Apple ID usado para firmar → Confiar.

Si la app no abre o se cierra al instante, revisa esos dos ajustes antes que nada.

## Compilación con Swift 6.2 / Xcode 26.3

`expo-modules-jsi@58.0.24` falla al compilar con Swift 6.2:

```
JavaScriptObject.swift:946:36: error: sending 'slot' risks causing data races
```

Es un diagnóstico de concurrencia estricta dentro del paquete de Expo, no del código de la app.
Mientras no exista una versión publicada con el arreglo, el proyecto aplica un parche mínimo desde
[`scripts/patch-expo-modules-jsi.sh`](../scripts/patch-expo-modules-jsi.sh):

- `npm install` lo ejecuta automáticamente (`postinstall`).
- Es idempotente: si el paquete ya está parcheado o ya trae el arreglo, no toca nada.
- El parche cruza el límite de aislamiento como un `Int` (Sendable) en lugar de enviar el puntero
  temporal, que en la práctica se ejecuta igual: el closure corre de forma síncrona en el mismo
  hilo.

Si `expo-modules-jsi` se actualiza, basta con volver a ejecutar `npm install`; si el error
desaparece solo, el script se convierte en un no-op y se puede borrar junto con el `postinstall`.

## Limitaciones actuales del build local

- La app se firma con un certificado de desarrollo gratuito: caduca a los ~7 días.
- Solo se instala en los dispositivos registrados en esa Mac/Xcode.
- Para distribuir a otras personas o publicar en App Store hace falta EAS Build y una cuenta de
  Apple Developer de pago (`eas build -p ios --profile preview`).

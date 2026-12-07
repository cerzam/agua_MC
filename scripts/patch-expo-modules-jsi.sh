#!/usr/bin/env bash
#
# Aplica un parche mínimo a `expo-modules-jsi` para que compile con Swift 6.2
# (Xcode 26.3+). Sin él, la compilación del xcframework falla con:
#
#   JavaScriptObject.swift:946:36: error: sending 'slot' risks causing data races
#
# El paquete construye una `JavaScriptValue.Slot` dentro de un closure aislado
# al `JavaScriptActor` a partir de un puntero a un buffer temporal. El análisis
# de aislamiento por regiones de Swift 6.2 considera que la región del buffer
# se "envía" al actor y luego se vuelve a usar fuera de él. El parche cruza el
# límite de aislamiento como un `Int` (Sendable) y reconstruye el puntero
# dentro del closure, que es lo mismo que ya hace el código: el closure se
# ejecuta de forma síncrona en el mismo hilo.
#
# Se ejecuta automáticamente en `npm install` (script `postinstall`) y es
# idempotente. Cuando Expo publique una versión con el arreglo, el parche no
# encuentra el patrón y no hace nada.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FILE="$ROOT/node_modules/expo-modules-jsi/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift"

if [[ ! -f "$FILE" ]]; then
  echo "[patch-expo-modules-jsi] expo-modules-jsi no está instalado; nada que parchear."
  exit 0
fi

python3 - "$FILE" <<'PY'
import pathlib
import sys

path = pathlib.Path(sys.argv[1])
source = path.read_text()

if "slotAddress" in source:
    print("[patch-expo-modules-jsi] Ya estaba parcheado.")
    raise SystemExit(0)

anchor = "    try runtime._withUnsafeGuaranteedRef { runtime in\n"
call = "        try encode(JavaScriptValue.Slot(slot), runtime)\n"

if anchor not in source or call not in source:
    print(
        "[patch-expo-modules-jsi] No se encontró el patrón esperado; "
        "probablemente expo-modules-jsi ya lo arregló. Sin cambios."
    )
    raise SystemExit(0)

patched_anchor = (
    "    // El puntero cruza el límite de aislamiento como `Int` (Sendable) para que el\n"
    "    // análisis de regiones de Swift 6.2 no considere enviado el buffer temporal.\n"
    "    let slotAddress = UInt(bitPattern: slot)\n"
    "    try runtime._withUnsafeGuaranteedRef { runtime in\n"
)

patched_call = (
    "        let pointer = UnsafeMutablePointer<facebook.jsi.Value>(bitPattern: slotAddress)!\n"
    "        try encode(JavaScriptValue.Slot(pointer), runtime)\n"
)

source = source.replace(anchor, patched_anchor, 1)
source = source.replace(call, patched_call, 1)
path.write_text(source)
print("[patch-expo-modules-jsi] Parche aplicado a JavaScriptObject.swift.")
PY

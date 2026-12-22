# gestion-modelos

Este archivo es corto a propósito: la regla de cada sección, sin el detalle. El porqué completo está en `docs/REGLAS.md`, **con la misma numeración**: antes de tocar un tema, leé su sección ahí. Uso normal: `README.md`.

`CONSUMIDORES.md` y el roadmap que se citan se sacaron del repo el 2026-08-10. Se leen con `git show 492e7eb^:CONSUMIDORES.md`.

## 1. El radio de daño

`prepare` corre `tsc` en el `npm install` de cada consumidor. Si `tsc` falla acá, ningún servicio puede instalar ni buildear. No se mergea a `main` sin `npm run build` verde acá y en al menos un consumidor NestJS y uno Angular. No hay tests ni CI que lo atajen: GitHub Actions está deshabilitado en este repo.

## 2. Los `z.custom` y los getters no son un error a arreglar

Un schema real en un populate que forma ciclo hace explotar el emisor de declaraciones (TS7056), y no en el archivo que tocaste sino en los que lo embeben. Si algo necesita saber a dónde apunta un populate, se anota con `.meta()`; no se cambia el tipo. Un objeto con getters no se spreadea (`{...Base}`): compila y rompe en runtime.

## 3. Un cambio de schema es un cambio de contrato

Agregar un campo opcional es seguro; renombrar o borrar no, porque los datos viejos conservan el nombre. Ids y fechas son `z.string()` a propósito. Modo strip por defecto; si hace falta conservar extras, `Schema.loose()` local. Sin `z.nativeEnum`, `.passthrough()`, `.strict()` ni `.strip()`.

## 4. `scripts/gen-json-schema.mjs`

Tiene decisiones que parecen raras y no lo son: una sola llamada a `z.toJSONSchema`, sin `--only`, sin un archivo por schema y con `unrepresentable: "any"`. Su `process.exit(1)` es la única red del repo: no se baja a warning.

## 5. Anotaciones y módulo Go

`go/` publica la metadata de persistencia que consume `gestion-datos-go`. No le faltan structs ni validación de bodies: es a propósito. npm y Go llevan el mismo número de versión, y el tag de Go es `go/vX.Y.Z`.

| Clave de `.meta()` | Dónde | Qué declara |
|---|---|---|
| `x-collection` | schema | colección Mongo |
| `x-bson` | propiedad | `objectId` / `date` / `mixed` |
| `x-ref` | propiedad | `@Prop({ref})`: el populate reemplaza el id en su lugar |
| `x-populate` | propiedad | `schema.virtual()`: `{ref, localField, foreignField, justOne}` |
| `x-setter` | propiedad | `uppercase` / `lowercase` |
| `x-computed` | propiedad | está en el tipo TS pero no se persiste ni se popula |

`x-bson: 'mixed'` es obligatorio donde el legacy tenía `@Prop({type: Object})`: sin eso se inventan casteos.

Acá va la forma del dato y su persistencia. Si dos APIs pueden discrepar legítimamente sobre algo, no va acá.

## 5 bis. Agregar o cambiar un campo

Estos schemas generan la metadata de un servicio en producción. Si falta un paso no hay error: el filtro devuelve 200 con lista vacía. Ya pasó con un campo de visibilidad por cliente.

1. Anotar el schema con la clave que corresponda (§5).
2. `npm run build && npm run gen:json-schema && npm run gen:bundle-go`, y commitear `go/esquema/bundle.json`. Este paso va siempre en el mismo PR.
3. Tag `go/vX.Y.Z`, con el número de `package.json`. Lo pushea una persona, o un agente con orden expresa.
4. En `gestion-datos-go`: subir el `go.mod` y correr `make sync-campos`.

## 6. Higiene

`dist/` es generado y no se edita. La única dependencia de runtime es `zod`, a propósito. Dependencias: chequeo de supply-chain y nunca versiones de menos de 7 días.

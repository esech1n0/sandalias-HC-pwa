@AGENTS.md

# Reglas de trabajo con Git y entornos (OBLIGATORIAS)

## Ramas
- **Todo el trabajo y todos los commits se hacen en la rama `develop`.** Es la rama de trabajo permanente.
- Antes de hacer cualquier commit, verificar que la rama actual sea `develop` (`git branch --show-current`). Si no lo es, cambiar a `develop` antes de commitear.
- **Nunca hacer commit directo en `main`.**
- **Solo hacer merge de `develop` hacia `main` cuando el propietario lo pida explícitamente**, en ese momento y para ese merge. Una autorización anterior no cuenta para merges futuros.
- No hacer push a `main` salvo como parte de un merge que el propietario pidió.

## Bases de datos y entornos separados
- Develop y producción usan **bases de datos Neon distintas** y se manejan como entornos divididos:
  - `DATABASE_URL` / `DIRECT_URL` → base de datos de **develop** (desarrollo y pruebas).
  - `DATABASE_URL_PROD` / `DIRECT_URL_PROD` → base de datos de **producción** (datos reales del negocio).
- **Los datos (registros/entidades) de develop nunca se copian, sincronizan ni mezclan con los de producción**, ni al revés. Un merge de código a `main` no implica mover datos.
- Lo único que pasa de develop a producción son las **migraciones de esquema** ya probadas en develop, y solo cuando el propietario lo pida (`npm run db:migrate:prod`).
- Nunca ejecutar `prisma migrate dev`, `migrate reset`, `db push`, seeds de prueba ni pruebas contra la base de producción.
- Nunca mostrar ni copiar credenciales de `.env` en commits, logs o respuestas.

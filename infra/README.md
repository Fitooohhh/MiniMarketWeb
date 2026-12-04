# Infraestructura AWS de MiniMarketWeb

Esta infraestructura usa AWS CDK con TypeScript para publicar únicamente el frontend compilado:

- Amazon S3 almacena el build de Vite.
- Amazon CloudFront publica la aplicación mediante HTTPS.
- CloudFormation administra el stack generado por CDK.
- Supabase continúa funcionando como base de datos.

## Validación local sin costo

Desde esta carpeta:

```powershell
npm install
npm run build
npx cdk synth
```

`cdk synth` solo genera la plantilla CloudFormation localmente. No crea recursos en AWS.

## Despliegue opcional

Solo después de revisar los costos y configurar credenciales AWS:

```powershell
npx cdk bootstrap
npx cdk deploy
```

La salida `CloudFrontUrl` será la URL pública. Para borrar los recursos:

```powershell
npx cdk destroy
```

No se configura dominio personalizado, Route 53, EC2, RDS ni Lambda.

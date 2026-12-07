# Despliegue de MiniMarket en Oracle Cloud

Esta configuración crea una VM pública de Oracle Cloud Infrastructure con:

- Canonical Ubuntu 24.04 para arquitectura ARM64.
- Shape `VM.Standard.A1.Flex`.
- 1 OCPU y 2 GB de memoria RAM.
- Red pública con acceso HTTP por el puerto 80.
- Docker instalado automáticamente mediante cloud-init.
- La imagen `fitooohhh/minimarket-web:latest` ejecutándose como `minimarket-web`.

El shape A1 es ARM64. La imagen del proyecto se publica como imagen multiplataforma para que también pueda ejecutarse en la VM ARM de Oracle.

El shape se puede cambiar mediante `instance_shape` sin modificar el resto de la infraestructura. Para una instancia x86 de pago con los mismos recursos se puede usar `VM.Standard.E4.Flex`; la imagen publicada también contiene la variante `linux/amd64`.

## Requisitos

1. Una cuenta de Oracle Cloud con una clave API configurada.
2. Terraform instalado.
3. Una clave SSH pública para acceder a Ubuntu.
4. Una clave de Groq para activar el asistente de IA.
5. Capacidad disponible para `VM.Standard.A1.Flex` en la región elegida. Oracle puede mostrar temporalmente `Out of host capacity`; en ese caso se debe cambiar de dominio de disponibilidad o reintentar.

## Configuración

Desde esta carpeta:

```powershell
Copy-Item terraform.tfvars.example terraform.tfvars
notepad terraform.tfvars
terraform init
terraform plan
terraform apply
```

Completa en `terraform.tfvars` los OCID, la huella, la ruta de la clave privada, el compartimento, la clave SSH y `groq_api_key`. El archivo queda ignorado por Git y no debe subirse al repositorio.

La configuración intenta localizar automáticamente la imagen más reciente de Canonical Ubuntu 24.04 compatible con `VM.Standard.A1.Flex`. Si Oracle no la devuelve para la región seleccionada, se puede indicar manualmente el `image_ocid` de una imagen Ubuntu 24.04 aarch64.

Si la región tiene más de un dominio de disponibilidad y aparece `Out of host capacity`, se puede indicar otro dominio en `availability_domain`. Santiago actualmente expone un único dominio en esta cuenta, por lo que en ese caso corresponde reintentar más tarde o utilizar otra región solo si la cuenta está suscrita a ella.

## Resultado

Al terminar, Terraform muestra:

- `public_ip`: IP pública de la VM.
- `application_url`: dirección HTTP del sistema.
- `instance_ocid`: identificador de la instancia.

El primer arranque tarda unos minutos mientras Ubuntu instala Docker, descarga la imagen y levanta el contenedor. Para verificarlo:

```powershell
ssh ubuntu@IP_PUBLICA
docker ps
curl http://localhost
```

Para consultar el registro de cloud-init dentro de la VM:

```bash
sudo cloud-init status --long
sudo journalctl -u cloud-final --no-pager
```

Para eliminar los recursos creados por esta configuración:

```powershell
terraform destroy
```

El estado de Terraform puede contener valores sensibles, incluida la clave de Groq incorporada en el `user_data`; por eso el estado está ignorado y debe conservarse de forma privada.

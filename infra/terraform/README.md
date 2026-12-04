# Terraform de MiniMarket Web

Esta carpeta prepara una VPC, subred pública, Internet Gateway, rutas, grupo de seguridad, IP pública elástica y una instancia Ubuntu 24.04.

## Validación sin crear recursos

```powershell
terraform init
terraform fmt -check
terraform validate
terraform plan -var-file=terraform.tfvars
```

`terraform plan` no crea recursos. Revisar siempre el plan antes de ejecutar `apply`.

## Aplicar y destruir

```powershell
terraform apply -var-file=terraform.tfvars
terraform destroy -var-file=terraform.tfvars
```

No subir `terraform.tfvars`, estados ni credenciales AWS al repositorio. El puerto SSH y VNC deben limitarse a la IP administrativa real.

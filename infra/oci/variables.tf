variable "tenancy_ocid" {
  description = "OCID de la tenancy de Oracle Cloud."
  type        = string
  sensitive   = true
}

variable "user_ocid" {
  description = "OCID del usuario de Oracle Cloud que posee la clave API."
  type        = string
  sensitive   = true
}

variable "fingerprint" {
  description = "Huella de la clave pública asociada al usuario."
  type        = string
  sensitive   = true
}

variable "private_key_path" {
  description = "Ruta absoluta a la clave privada de la API de OCI."
  type        = string
}

variable "region" {
  description = "Región de OCI donde se desplegará la VM."
  type        = string
}

variable "compartment_ocid" {
  description = "OCID del compartimento de destino."
  type        = string
}

variable "ssh_public_key" {
  description = "Clave pública SSH para acceder a Ubuntu."
  type        = string
}

variable "image_ocid" {
  description = "OCID opcional de una imagen Ubuntu 24.04 aarch64. Si se omite, se elige la más reciente."
  type        = string
  default     = ""
}

variable "availability_domain" {
  description = "Dominio de disponibilidad opcional. Si queda vacío se usa el primero de la región."
  type        = string
  default     = ""
}

variable "instance_display_name" {
  description = "Nombre visible de la instancia."
  type        = string
  default     = "minimarket-web"
}

variable "instance_shape" {
  description = "Shape de OCI. A1 es ARM y suele ser Always Free; E4 es x86 y puede ser de pago."
  type        = string
  default     = "VM.Standard.A1.Flex"
}

variable "docker_image" {
  description = "Imagen pública de Docker Hub que ejecutará la VM."
  type        = string
  default     = "fitooohhh/minimarket-web:latest"
}

variable "groq_api_key" {
  description = "Clave de Groq para las funciones del asistente. Se guarda como valor sensible en el estado de Terraform."
  type        = string
  sensitive   = true
  default     = ""
}

variable "groq_model" {
  description = "Modelo de Groq utilizado por el backend."
  type        = string
  default     = "openai/gpt-oss-120b"
}

variable "vcn_cidr" {
  description = "CIDR de la red virtual."
  type        = string
  default     = "10.20.0.0/16"
}

variable "subnet_cidr" {
  description = "CIDR de la subred pública."
  type        = string
  default     = "10.20.10.0/24"
}

variable "admin_cidr" {
  description = "CIDR autorizado para SSH. Recomendado: tu IP pública seguida de /32."
  type        = string
  default     = "0.0.0.0/0"
}

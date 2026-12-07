output "instance_ocid" {
  description = "OCID de la instancia creada."
  value       = oci_core_instance.minimarket.id
}

output "public_ip" {
  description = "IP pública de la instancia."
  value       = oci_core_instance.minimarket.public_ip
}

output "application_url" {
  description = "URL pública del sistema."
  value       = "http://${oci_core_instance.minimarket.public_ip}"
}

output "ubuntu_image_ocid" {
  description = "Imagen Ubuntu 24.04 utilizada."
  value       = local.ubuntu_image_ocid
}

output "shape" {
  description = "Shape y recursos solicitados."
  value       = "${var.instance_shape} - 1 OCPU - 2 GB RAM"
}

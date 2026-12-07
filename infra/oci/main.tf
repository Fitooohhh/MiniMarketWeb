data "oci_identity_availability_domains" "available" {
  compartment_id = var.tenancy_ocid
}

data "oci_core_images" "ubuntu_2404" {
  count                    = var.image_ocid == "" ? 1 : 0
  compartment_id           = var.compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = "VM.Standard.A1.Flex"
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

locals {
  ubuntu_image_ocid = var.image_ocid != "" ? var.image_ocid : data.oci_core_images.ubuntu_2404[0].images[0].id
  selected_ad       = var.availability_domain != "" ? var.availability_domain : data.oci_identity_availability_domains.available.availability_domains[0].name
}

resource "oci_core_vcn" "minimarket" {
  compartment_id = var.compartment_ocid
  cidr_blocks    = [var.vcn_cidr]
  display_name   = "minimarket-vcn"
  dns_label      = "minimarket"
}

resource "oci_core_internet_gateway" "minimarket" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.minimarket.id
  display_name   = "minimarket-internet-gateway"
  enabled        = true
}

resource "oci_core_route_table" "minimarket" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.minimarket.id
  display_name   = "minimarket-public-routes"

  route_rules {
    destination       = "0.0.0.0/0"
    destination_type  = "CIDR_BLOCK"
    network_entity_id = oci_core_internet_gateway.minimarket.id
  }
}

resource "oci_core_security_list" "minimarket" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.minimarket.id
  display_name   = "minimarket-public-security"

  ingress_security_rules {
    protocol = "6"
    source   = var.admin_cidr

    tcp_options {
      min = 22
      max = 22
    }
  }

  ingress_security_rules {
    protocol = "6"
    source   = "0.0.0.0/0"

    tcp_options {
      min = 80
      max = 80
    }
  }

  ingress_security_rules {
    protocol = "6"
    source   = "0.0.0.0/0"

    tcp_options {
      min = 443
      max = 443
    }
  }

  egress_security_rules {
    protocol    = "all"
    destination = "0.0.0.0/0"
  }
}

resource "oci_core_subnet" "public" {
  compartment_id             = var.compartment_ocid
  vcn_id                     = oci_core_vcn.minimarket.id
  cidr_block                 = var.subnet_cidr
  display_name               = "minimarket-public-subnet"
  dns_label                  = "public"
  route_table_id             = oci_core_route_table.minimarket.id
  security_list_ids          = [oci_core_security_list.minimarket.id]
  prohibit_public_ip_on_vnic = false
}

resource "oci_core_instance" "minimarket" {
  availability_domain = local.selected_ad
  compartment_id      = var.compartment_ocid
  display_name        = var.instance_display_name
  shape               = "VM.Standard.A1.Flex"

  shape_config {
    ocpus         = 1
    memory_in_gbs = 2
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.public.id
    assign_public_ip = true
    hostname_label   = "minimarket"
  }

  source_details {
    source_type             = "image"
    source_id               = local.ubuntu_image_ocid
    boot_volume_size_in_gbs = 50
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
    user_data = base64encode(templatefile("${path.module}/cloud-init.yaml.tftpl", {
      docker_image = var.docker_image
      groq_api_key = var.groq_api_key
      groq_model   = var.groq_model
    }))
  }
}

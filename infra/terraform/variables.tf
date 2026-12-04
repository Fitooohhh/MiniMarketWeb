variable "aws_region" {
  type    = string
  default = "us-east-1"
}
variable "project_name" {
  type    = string
  default = "minimarket"
}
variable "vpc_cidr" {
  type    = string
  default = "10.20.0.0/16"
}
variable "public_subnet_cidr" {
  type    = string
  default = "10.20.1.0/24"
}
variable "instance_type" {
  type    = string
  default = "t3.micro"
}
variable "key_name" {
  type        = string
  description = "Existing AWS EC2 key pair name"
}
variable "admin_cidr" {
  type        = string
  description = "Your public IP in CIDR notation, for example 203.0.113.10/32"
}

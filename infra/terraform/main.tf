terraform {
  required_version = ">= 1.6.0"
  backend "s3" {
    bucket       = "minimarket-terraform-state-122114398324"
    key          = "minimarket/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_ami" "ubuntu_2404" {
  most_recent = true
  owners      = ["099720109477"]
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
  filter {
    name   = "root-device-type"
    values = ["ebs"]
  }
}

resource "aws_vpc" "minimarket" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = "minimarket-vpc" }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.minimarket.id
  cidr_block              = var.public_subnet_cidr
  availability_zone       = data.aws_availability_zones.available.names[0]
  map_public_ip_on_launch = true
  tags                    = { Name = "minimarket-public-subnet" }
}

resource "aws_internet_gateway" "minimarket" {
  vpc_id = aws_vpc.minimarket.id
  tags   = { Name = "minimarket-igw" }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.minimarket.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.minimarket.id
  }
  tags = { Name = "minimarket-public-routes" }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_security_group" "web" {
  name        = "minimarket-web-sg"
  description = "HTTP, HTTPS, SSH and restricted VNC for MiniMarket"
  vpc_id      = aws_vpc.minimarket.id

  ingress {
    description = "HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "SSH admin"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }
  ingress {
    description = "VNC admin"
    from_port   = 5901
    to_port     = 5901
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "minimarket-web-sg" }
}

resource "aws_instance" "minimarket" {
  ami                         = data.aws_ami.ubuntu_2404.id
  instance_type               = var.instance_type
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.web.id]
  key_name                    = var.key_name
  associate_public_ip_address = true
  user_data                   = file("${path.module}/bootstrap.sh")
  tags                        = { Name = "minimarket-ubuntu-2404" }
}

resource "aws_eip" "minimarket" {
  domain   = "vpc"
  instance = aws_instance.minimarket.id
  tags     = { Name = "minimarket-public-ip" }
}

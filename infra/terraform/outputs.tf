output "instance_id" { value = aws_instance.minimarket.id }
output "public_ip" { value = aws_eip.minimarket.public_ip }
output "public_subnet_id" { value = aws_subnet.public.id }
output "security_group_id" { value = aws_security_group.web.id }

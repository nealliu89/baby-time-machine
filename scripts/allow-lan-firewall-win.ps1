$ruleName = 'Time Machine 3001 - Local Subnet Only'
$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if ($existing) {
  Remove-NetFirewallRule -DisplayName $ruleName
}
New-NetFirewallRule `
  -DisplayName $ruleName `
  -Direction Inbound `
  -Action Allow `
  -Protocol TCP `
  -LocalPort 3001 `
  -RemoteAddress LocalSubnet `
  -Profile Private | Out-Null

Write-Host "已放行同局域网访问 Time Machine (TCP 3001, 仅限专用网络 LocalSubnet)。"

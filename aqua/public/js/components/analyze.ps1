$files = @("LoginPage.jsx", "Dashboard.jsx", "Header.jsx", "SideNav.jsx")
foreach ($file in $files) {
    Write-Host "`n=== $file ===" -ForegroundColor Cyan
    $content = Get-Content -Path $file -Raw
    $openBraces = @($content | Select-String -Pattern '{' -AllMatches).Matches.Count
    $closeBraces = @($content | Select-String -Pattern '}' -AllMatches).Matches.Count
    $openTags = @($content | Select-String -Pattern '<[a-zA-Z]' -AllMatches).Matches.Count
    $closeTags = @($content | Select-String -Pattern '</[a-zA-Z]' -AllMatches).Matches.Count
    $selfClosingTags = @($content | Select-String -Pattern '/>' -AllMatches).Matches.Count
    
    Write-Host "Braces: Open=$openBraces, Close=$closeBraces" -ForegroundColor White
    Write-Host "Tags: Open=$openTags, Close=$closeTags, Self-closing=$selfClosingTags" -ForegroundColor White
    $expected = $openTags - $selfClosingTags
    Write-Host "Expected close tags: $expected, Actual: $closeTags" -ForegroundColor White
}

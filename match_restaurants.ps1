$text = [System.IO.File]::ReadAllText('e:\rasjebel\server\seed-data.json')
$json = $text | ConvertFrom-Json
$names = @(
    "ACACIA",
    "Arrow Sports Cafe",
    "Alexis Restocafe",
    "RESTO 7070",
    "Restaurant pizzeria Digrandi food",
    "Pizzeria bouakline food",
    "Delizza",
    "Pizzeria le Bon Goût",
    "Pizzeria Da Pino",
    "Restaurant Dar El Bey",
    "Salon relax",
    "Café de l'escale",
    "Café Rayen",
    "Choc O Là"
)

$slugify = { param($val) 
    $s = $val.ToLower().Normalize([System.Text.NormalizationForm]::FormD)
    $s = [System.Text.RegularExpressions.Regex]::Replace($s, '\p{Mn}', '')
    $s = [System.Text.RegularExpressions.Regex]::Replace($s, '[^a-z0-9]+', '-')
    $s = $s.Trim('-')
    if ($s.Length -gt 210) { $s = $s.Substring(0, 210) }
    return $s
}

for ($i = 0; $i -lt $json.businesses.Count; $i++) {
    $b = $json.businesses[$i]
    $slug = & $slugify $b.Nom
    $fullSlug = "$slug-$($i+1)"
    foreach ($n in $names) {
        if ($b.Nom -like "*$n*" -or $n -like "*$($b.Nom)*") {
            Write-Host "$n ==> ID: $($b.ID), Slug: $fullSlug, Nom: $($b.Nom)"
        }
    }
}

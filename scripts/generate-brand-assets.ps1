Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets-src'
New-Item -ItemType Directory -Force $assets | Out-Null

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-Icon([int]$size, [string]$outPath) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    $s = $size / 1024.0
    $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
    $clip = New-RoundedPath (28 * $s) (28 * $s) (968 * $s) (968 * $s) (208 * $s)
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(255, 4, 14, 30), [System.Drawing.Color]::FromArgb(255, 10, 42, 66), 90)
    $g.FillPath($bg, $clip)
    $g.SetClip($clip)

    $rnd = New-Object System.Random(7)
    for ($i = 0; $i -lt 90; $i++) {
        $x = $rnd.NextDouble() * $size
        $y = $rnd.NextDouble() * $size * 0.62
        $r = (0.8 + $rnd.NextDouble() * 2.0) * $s
        $a = 70 + $rnd.Next(0, 130)
        $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, 220, 245, 255))
        $g.FillEllipse($brush, $x, $y, $r, $r)
        $brush.Dispose()
    }

    # Aurora glow layers
    $auroraSets = @(
        @{ Color = [System.Drawing.Color]::FromArgb(255, 80, 255, 190); Points = @(40, 470, 250, 250, 560, 520, 1010, 250) },
        @{ Color = [System.Drawing.Color]::FromArgb(255, 70, 200, 255); Points = @(20, 620, 300, 380, 640, 600, 1030, 360) },
        @{ Color = [System.Drawing.Color]::FromArgb(255, 150, 120, 255); Points = @(120, 330, 380, 470, 700, 300, 1000, 480) }
    )

    foreach ($set in $auroraSets) {
        $p = $set.Points
        for ($layer = 5; $layer -ge 1; $layer--) {
            $alpha = [int](10 + (6 - $layer) * 7)
            $width = (18 + $layer * 26) * $s
            $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($alpha, $set.Color), $width)
            $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
            $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
            $path = New-Object System.Drawing.Drawing2D.GraphicsPath
            $path.AddBezier($p[0] * $s, $p[1] * $s, $p[2] * $s, $p[3] * $s, $p[4] * $s, $p[5] * $s, $p[6] * $s, $p[7] * $s)
            $g.DrawPath($pen, $path)
            $path.Dispose()
            $pen.Dispose()
        }
        $core = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, $set.Color), 6 * $s)
        $core.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
        $core.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
        $corePath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $corePath.AddBezier($p[0] * $s, $p[1] * $s, $p[2] * $s, $p[3] * $s, $p[4] * $s, $p[5] * $s, $p[6] * $s, $p[7] * $s)
        $g.DrawPath($core, $corePath)
        $corePath.Dispose()
        $core.Dispose()
    }

    # Ice floe shadow
    $shadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, 10, 30, 50))
    $g.FillEllipse($shadow, 236 * $s, 792 * $s, 552 * $s, 92 * $s)
    $shadow.Dispose()

    # Ice floe
    $floe = New-Object System.Drawing.Drawing2D.GraphicsPath
    $floe.AddBezier(60 * $s, 760 * $s, 180 * $s, 690 * $s, 330 * $s, 720 * $s, 470 * $s, 700 * $s)
    $floe.AddBezier(470 * $s, 700 * $s, 660 * $s, 675 * $s, 830 * $s, 720 * $s, 970 * $s, 745 * $s)
    $floe.AddLine([float](970 * $s), [float](980 * $s), [float](60 * $s), [float](980 * $s))
    $floe.CloseFigure()
    $floeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.RectangleF(0, (680 * $s), $size, (340 * $s))), [System.Drawing.Color]::FromArgb(255, 244, 253, 255), [System.Drawing.Color]::FromArgb(255, 168, 214, 236), 90)
    $g.FillPath($floeBrush, $floe)
    $floePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(150, 255, 255, 255), 5 * $s)
    $g.DrawPath($floePen, $floe)

    # Igloo dome
    $cx = 512 * $s
    $baseY = 802 * $s
    $rx = 240 * $s
    $ry = 212 * $s
    $dome = New-Object System.Drawing.Drawing2D.GraphicsPath
    $dome.AddBezier($cx - $rx, $baseY, $cx - $rx, $baseY - $ry * 1.15, $cx + $rx, $baseY - $ry * 1.15, $cx + $rx, $baseY)
    $dome.CloseFigure()
    $domeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.RectangleF(($cx - $rx), ($baseY - $ry), ($rx * 2), $ry)), [System.Drawing.Color]::FromArgb(255, 255, 255, 255), [System.Drawing.Color]::FromArgb(255, 205, 232, 244), 90)
    $g.FillPath($domeBrush, $dome)
    $domePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(190, 140, 196, 220), 4 * $s)
    $g.DrawPath($domePen, $dome)

    # Block seams clipped to the dome
    $state = $g.Save()
    $g.SetClip($dome, [System.Drawing.Drawing2D.CombineMode]::Intersect)
    $seam = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 126, 178, 204), 4 * $s)
    foreach ($k in 1..3) {
        $yy = $baseY - $ry * (0.22 * $k)
        $ww = $rx * (1.0 - 0.16 * $k)
        $g.DrawArc($seam, $cx - $ww, $yy - $ry * 0.34, $ww * 2, $ry * 0.68, 200, 140)
    }
    for ($i = -3; $i -le 3; $i++) {
        $xx = $cx + $i * ($rx / 3.6)
        $g.DrawLine($seam, $xx, $baseY - $ry * 0.92, $xx + $i * 8 * $s, $baseY)
    }
    $g.Restore($state)
    $seam.Dispose()

    # Entrance
    $door = New-Object System.Drawing.Drawing2D.GraphicsPath
    $door.AddArc(($cx - 62 * $s), ($baseY - 118 * $s), (124 * $s), (124 * $s), 180, 180)
    $door.AddLine([float]($cx + 62 * $s), [float]$baseY, [float]($cx - 62 * $s), [float]$baseY)
    $door.CloseFigure()
    $doorBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 8, 22, 34))
    $g.FillPath($doorBrush, $door)
    $doorBrush.Dispose()

    $glowState = $g.Save()
    $g.SetClip($door, [System.Drawing.Drawing2D.CombineMode]::Intersect)
    $glowRect = New-Object System.Drawing.RectangleF(($cx - 70 * $s), ($baseY - 86 * $s), (140 * $s), (86 * $s))
    $glowBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($glowRect, [System.Drawing.Color]::FromArgb(0, 255, 190, 110), [System.Drawing.Color]::FromArgb(135, 255, 168, 78), 90)
    $g.FillRectangle($glowBrush, $glowRect)
    $glowBrush.Dispose()
    $g.Restore($glowState)

    # Outline ring and vignette
    $border = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(150, 125, 255, 208), 10 * $s)
    $g.DrawPath($border, $clip)
    $border.Dispose()

    $vignette = New-Object System.Drawing.Drawing2D.GraphicsPath
    $vignette.AddEllipse((-220 * $s), (-220 * $s), (1464 * $s), (1464 * $s))
    $vignetteBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($vignette)
    $vignetteBrush.CenterColor = [System.Drawing.Color]::FromArgb(0, 0, 0, 0)
    $vignetteBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(110, 0, 4, 12))
    $g.FillRectangle($vignetteBrush, $rect)
    $vignetteBrush.Dispose()
    $vignette.Dispose()
    $g.ResetClip()

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

function New-Splash([int]$w, [int]$h, [string]$outPath, [string]$iconPath) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $rect = New-Object System.Drawing.RectangleF(0, 0, $w, $h)
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(255, 4, 14, 30), [System.Drawing.Color]::FromArgb(255, 9, 38, 60), 90)
    $g.FillRectangle($bg, $rect)

    $rnd = New-Object System.Random(11)
    for ($i = 0; $i -lt 130; $i++) {
        $x = $rnd.NextDouble() * $w
        $y = $rnd.NextDouble() * $h
        $r = 0.6 + $rnd.NextDouble() * 1.8
        $a = 40 + $rnd.Next(0, 120)
        $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, 220, 245, 255))
        $g.FillEllipse($brush, $x, $y, $r, $r)
        $brush.Dispose()
    }

    $icon = [System.Drawing.Image]::FromFile($iconPath)
    $iconSize = [int]([Math]::Min($w, $h) * 0.52)
    $x = [int](($w - $iconSize) / 2)
    $y = [int](($h - $iconSize) / 2 - [Math]::Min($w, $h) * 0.08)
    $g.DrawImage($icon, $x, $y, $iconSize, $iconSize)
    $icon.Dispose()

    $titleSize = [Math]::Max(18, [int]([Math]::Min($w, $h) * 0.075))
    $subSize = [Math]::Max(10, [int]($titleSize * 0.36))
    $titleFont = New-Object System.Drawing.Font('Segoe UI', $titleSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $subFont = New-Object System.Drawing.Font('Segoe UI', $subSize, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $center = New-Object System.Drawing.StringFormat
    $center.Alignment = [System.Drawing.StringAlignment]::Center
    $titleRect = New-Object System.Drawing.RectangleF(0, ($y + $iconSize + 6), $w, ($titleSize * 1.5))
    $subRect = New-Object System.Drawing.RectangleF(0, ($y + $iconSize + 6 + $titleSize * 1.25), $w, ($subSize * 2))
    $titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 236, 253, 255))
    $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 125, 255, 208))
    $g.DrawString('AURORA DRIFT', $titleFont, $titleBrush, $titleRect, $center)
    $subtitle = 'EXPEDI' + [char]0x00C7 + [char]0x00C3 + 'O BOREAL'
    $g.DrawString($subtitle, $subFont, $subBrush, $subRect, $center)
    $titleBrush.Dispose()
    $subBrush.Dispose()
    $titleFont.Dispose()
    $subFont.Dispose()

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

$iconPath = Join-Path $assets 'icon-source.png'
New-Icon 1024 $iconPath
Write-Output "icon -> $iconPath"

$res = Join-Path $root 'android\app\src\main\res'
$splashes = @(
    @{ W = 480; H = 320; P = 'drawable\splash.png' },
    @{ W = 480; H = 320; P = 'drawable-land-mdpi\splash.png' },
    @{ W = 800; H = 480; P = 'drawable-land-hdpi\splash.png' },
    @{ W = 1280; H = 720; P = 'drawable-land-xhdpi\splash.png' },
    @{ W = 1600; H = 960; P = 'drawable-land-xxhdpi\splash.png' },
    @{ W = 1920; H = 1280; P = 'drawable-land-xxxhdpi\splash.png' },
    @{ W = 320; H = 480; P = 'drawable-port-mdpi\splash.png' },
    @{ W = 480; H = 800; P = 'drawable-port-hdpi\splash.png' },
    @{ W = 720; H = 1280; P = 'drawable-port-xhdpi\splash.png' },
    @{ W = 960; H = 1600; P = 'drawable-port-xxhdpi\splash.png' },
    @{ W = 1280; H = 1920; P = 'drawable-port-xxxhdpi\splash.png' }
)

foreach ($item in $splashes) {
    $target = Join-Path $res $item.P
    New-Splash $item.W $item.H $target $iconPath
}
Write-Output "splashes -> $($splashes.Count)"

<?php
declare(strict_types=1);

require_once 'php/controladorClasificaciones.php';
$controlador = new ControladorClasificaciones();
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>

<html lang="es">

<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="José David Cabo Stroup" />
    <meta name="description" content="Documento clasificaciones.php del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <link rel="icon" href="multimedia/lavuelta_icono.ico" />
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="index.html" title="Página de inicio de LaVuelta2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página de inicio de LaVuelta2026">Inicio</a>
            <a href="ciclista.html" title="Información sobre el ciclista">Ciclista</a>
            <a href="equipo.html" title="Información sobre el equipo">Equipo</a>
            <a href="etapa.html" title="Información sobre la etapa">Etapa</a>
            <a href="meteorologia.html" title="Información sobre el tiempo meteorológico">Meteorología</a>
            <a href="clasificaciones.php" title="Información sobre las clasificaciones" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juegos de LaVuelta2026">Juegos</a>
            <a href="ayuda.html" title="Información de ayuda de LaVuelta2026">Ayuda</a>
        </nav>
    </header>
    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="multimedia/buscador.png" alt="Icono de una lupa" width="16" height="16"></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…">
        </search>
        <a href="php/admin.php" title="Administración de LaVuelta2026">
            <img src="multimedia/admin.png" alt="icono admin" width="16" height="16"> Admin
        </a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="index.html" title="Página de inicio de LaVuelta2026">Inicio</a></li>
            <li> >> </li>
            <li>Clasificaciones</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>
    <footer>
        <p>José David Cabo Stroup</p>
        <address><a href="mailto:UO300535@uniovi.es">UO300535@uniovi.es</a></address>
    </footer>
</body>

</html>
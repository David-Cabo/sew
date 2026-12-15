<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorClasificaciones.php
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>LaVuelta2026: Administración</title>

    <!-- AÑADIR 
          metadatos author y description del proyecto 
    <meta name="author" content="AÑADIR REALES">
    <meta name="description" content="AÑADIR METADATOS REALES"> -->
    
    <meta name="author" content="José David Cabo Stroup">
    <meta name="description" content="Documento admin.php del proyecto LaVuelta2026">
    
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <!-- COMPROBAR 
          ENLACES -->
    <link rel="icon" href="../multimedia/lavuelta_icono.ico">
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css">
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css">

    <script src="../js/buscador.js" defer></script>
    <script src="../js/menu.js" defer></script>
</head>

<body>

<header>
    
     <!-- COPIAR EL HEADER DEL PROYECTO 

      ACTUALIZAR LOS ENLACES TENIENDO EN CUENTA LA UBICACIÓN DE admin.php
        href="../index.html" -- Inicio 
        href="../ciclista.html" -- Ciclista
        href="../equipo.html"  -- Equipo
        href="../etapa.html" -- Etapa
        href="../meteorologia.html" -- Meteorología
        href="../clasificaciones.php" -- Clasificaciones
        href="../juegos.html" -- Juegos
        href="../ayuda.html" -- Ayuda
      
      -->
    <h1><a href="../index.html" title="Página de inicio de LaVuelta2026">LaVuelta2026</a></h1>
    <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
    <nav>
        <a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a>
        <a href="../ciclista.html" title="Información sobre el ciclista">Ciclista</a>
        <a href="../equipo.html" title="Información sobre el equipo">Equipo</a>
        <a href="../etapa.html" title="Información sobre la etapa">Etapa</a>
        <a href="../meteorologia.html" title="Información sobre el tiempo meteorológico">Meteorología</a>
        <a href="../clasificaciones.php" title="Información sobre las clasificaciones">Clasificaciones</a>
        <a href="../juegos.html" title="Juegos de LaVuelta2026">Juegos</a>
        <a href="../ayuda.html" title="Información de ayuda de LaVuelta2026">Ayuda</a>
    </nav>
</header>

<!-- Herramientas -->
<div>
    <!--AÑADIR el contenedor anónimo Herramientas
    que contiene Buscador y Admin 
    
    AJUSTAR la ruta de los enlaces  
    INCORPORAR aria-current="page" en el enlace Admin-->

    <search aria-label="Buscador">
        <label for="busqueda"><img src="../multimedia/buscador.png" alt="Icono de una lupa" width="16" height="16"></label>
        <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…">
    </search>
    <a href="admin.php" aria-current="page" title="Administración de LaVuelta2026">
        <img src="../multimedia/admin.png" alt="icono admin" width="16" height="16"> Admin
    </a>
</div>

<nav aria-label="migas">
    <!-- COPIAR LAS MIGAS DEL PROYECTO 
     
    ACTUALIZAR EL ENLACE A LA PÁGINA PRINCIPAL 
        href="../index.html" 
    AÑADIR "Admin"         
    -->
    <ol>
        <li><a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a></li>
        <li> >> </li>
        <li>Admin</li>
    </ol>
</nav>


<main>
    <!--Muestra el resultado obtenido de la invocación del método obtenerContenidoMain() de la Clase ControladorClasificaciones-->
    <?= $contenidoMain ?>
</main>

<footer>
    <!-- COPIAR EL FOOTER DEL PROYECTO 
    
    -->
    <p>José David Cabo Stroup</p>
    <address><a href="mailto:UO300535@uniovi.es">UO300535@uniovi.es</a></address>
</footer>

</body>
</html>

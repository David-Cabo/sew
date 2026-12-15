<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Declaración de atributos de la clase */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        /* Inicialización de los atributos de la clase */
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false || trim($contenido) === '') {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $conexion->multi_query($sql);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());
            return "Base de datos creada.";
        } catch (Throwable $e) {
            return "Error: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $conexion->multi_query($sql);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());
            return "Base de datos borrada.";
        } catch (Throwable $e) {
            return "Error: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el mét-odo */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $conexion->multi_query($sql);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->more_results() && $conexion->next_result());
            return "Base de datos reinicializada.";
        } catch (Throwable $e) {
            return "Error: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $archivo = false;
        try {
            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $archivo = fopen(__DIR__ . "/etapas.csv", "r");
            if ($archivo === false) {
                throw new RuntimeException("No se pudo abrir etapas.csv.");
            }
            fgetcsv($archivo, 0, ";", '"', "");
            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($sql);
            $total = 0;
            while (($fila = fgetcsv($archivo, 0, ";", '"', "")) !== false) {
                if ($fila === [null]) {
                    continue;
                }
                if (count($fila) !== 6) {
                    throw new RuntimeException("Registro de etapa incompleto.");
                }
                $etapa = (int) $fila[0];
                $fecha = $fila[1];
                $salida = $fila[2];
                $llegada = $fila[3];
                $kilometros = (float) str_replace(",", ".", $fila[4]);
                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $total++;
            }
            $conexion->commit();
            return "Etapas cargadas: $total.";
        } catch (Throwable $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error: " . $e->getMessage();
        } finally {
            if (is_resource($archivo)) {
                fclose($archivo);
            }
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentencia = null;
        $insertarCorredor = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new RuntimeException("No se pudo leer lavuelta.json.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);
            if (!isset($datos["equipos"]) || !is_array($datos["equipos"])) {
                throw new RuntimeException("El JSON no contiene equipos.");
            }
            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $insertarCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));
            $idEquipo = 0;
            $totalCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigo = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentencia->bind_param("iss", $idEquipo, $codigo, $nombreEquipo);
                $sentencia->execute();
                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $insertarCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $insertarCorredor->execute();
                    $totalCorredores++;
                }
            }
            $conexion->commit();
            return "Equipos cargados: $idEquipo. Corredores cargados: $totalCorredores.";
        } catch (Throwable $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error: " . $e->getMessage();
        } finally {
            if ($insertarCorredor !== null) {
                $insertarCorredor->close();
            }
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        $erroresAnteriores = libxml_use_internal_errors(true);
        try {
            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new RuntimeException("No se pudo leer abandonos.xml.");
            }
            $datos = new SimpleXMLElement($contenido);
            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));
            $total = 0;
            foreach ($datos->etapa as $etapa) {
                $numero = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $sentencia->bind_param("iis", $dorsal, $numero, $motivo);
                    $sentencia->execute();
                    $total++;
                }
            }
            $conexion->commit();
            return "Abandonos cargados: $total.";
        } catch (Throwable $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error: " . $e->getMessage();
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($erroresAnteriores);
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa < 1 || $numEtapa > 21) {
            throw new InvalidArgumentException("La etapa debe estar entre 1 y 21.");
        }
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $archivo = false;
            try {
                $archivo = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($archivo === false) {
                    throw new RuntimeException("No se pudo abrir etapa21.csv.");
                }
                fgetcsv($archivo, 0, ";", '"', "");
                $corredores = [];
                while (($fila = fgetcsv($archivo, 0, ";", '"', "")) !== false) {
                    if ($fila === [null]) {
                        continue;
                    }
                    if (count($fila) !== 8) {
                        throw new RuntimeException("Registro de clasificacion incompleto.");
                    }
                    $corredores[] = new Corredor(...$fila);
                }
                return $corredores;
            } catch (Throwable $e) {
                throw new RuntimeException("Error al leer la etapa 21: " . $e->getMessage(), 0, $e);
            } finally {
                if (is_resource($archivo)) {
                    fclose($archivo);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el mét-odo descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new InvalidArgumentException("La etapa debe estar entre 1 y 21.");
            }
            set_time_limit(0);
            $clasificaciones = [];
            $sinDatos = [];
            for ($numero = 1; $numero <= $etapa; $numero++) {
                $clasificaciones[$numero] = $this->descargarDatosEtapa($numero);
            }
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));
            $total = 0;
            foreach ($clasificaciones as $numero => $corredores) {
                $cargados = 0;
                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    $posicion = (int) $corredor->puesto;
                    if ($dorsal === 0 || $posicion === 0) {
                        continue;
                    }
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);
                    $sentencia->bind_param("iiiiii", $numero, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $total++;
                    $cargados++;
                }
                if ($cargados === 0) {
                    $sinDatos[] = $numero;
                }
            }
            $mensaje = "Clasificaciones cargadas de las etapas 1 a $etapa: $total registros.";
            if ($sinDatos !== []) {
                $mensaje .= " Sin clasificacion publicada en las etapas: " . implode(", ", $sinDatos) . ".";
            }
            $conexion->commit();
            return $mensaje;
        } catch (Throwable $e) {
            if ($conexion !== null) {
                $conexion->rollback();
            }
            return "Error: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Mét-odo que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $etapa = (int) ($resultado->fetch_assoc()["ultima"] ?? 0);
            $resultado->free();
            return [
                'etapaActual' => $etapa,
                'infoEtapa'   => $etapa === 0 ? "" : $this->obtenerInfoEtapa($conexion, $etapa),
                'etapa'       => $etapa === 0 ? [] : $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                'general'     => $etapa === 0 ? [] : $this->obtenerClasificacionGeneral($conexion, $etapa),
                'equipos'     => $etapa === 0 ? [] : $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } catch (Throwable $e) {
            throw new RuntimeException("No se pudieron consultar las clasificaciones: " . $e->getMessage(), 0, $e);
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();
            if ($fila === null) {
                return "";
            }
            $fecha = new DateTimeImmutable($fila["fecha"]);
            return $fila["salida"] . " > " . $fila["llegada"] . " - " . $fecha->format("d/m/Y");
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            return $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        try {
            $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $sentencia->execute();
            $clasificacion = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
            foreach ($clasificacion as $indice => &$fila) {
                $fila["posicion"] = $indice + 1;
                $fila["tiempo"] = $fila["tiempo_total"];
            }
            unset($fila);
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        try {
            $sentencia->bind_param("i", $hastaEtapa);
            $sentencia->execute();
            $resultado = $sentencia->get_result();
            $equipos = [];
            $contadores = [];
            while ($fila = $resultado->fetch_assoc()) {
                $etapa = (int) $fila["etapa"];
                $idEquipo = (int) $fila["id_equipo"];
                $contadores[$etapa][$idEquipo] = ($contadores[$etapa][$idEquipo] ?? 0) + 1;
                if ($contadores[$etapa][$idEquipo] > 3) {
                    continue;
                }
                if (!isset($equipos[$idEquipo])) {
                    $equipos[$idEquipo] = [
                        'codigo_uci' => $fila["codigo_uci"],
                        'equipo' => $fila["equipo"],
                        'total_segundos' => 0
                    ];
                }
                $equipos[$idEquipo]["total_segundos"] += (int) $fila["tiempo_segundos"];
            }
            $clasificacion = array_values($equipos);
            usort($clasificacion, fn(array $a, array $b): int => $a["total_segundos"] <=> $b["total_segundos"]);
            foreach ($clasificacion as $indice => &$equipo) {
                $segundos = $equipo["total_segundos"];
                $equipo["posicion"] = $indice + 1;
                $equipo["tiempo"] = sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60);
            }
            unset($equipo);
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos

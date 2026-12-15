class Etapa {
    xml;
    selector;
    principal;
    aviso;
    cargadorKML;

    constructor() {
        this.selector = document.getElementById("archivoXML");
        this.principal = $("main");
        this.aviso = $("<p>").attr("role", "alert");
        this.selector.addEventListener("change", () => this.cargarArchivo());
    }

    cargarArchivo() {
        const archivo = this.selector.files[0];
        if (!archivo) {
            return;
        }
        this.aviso.remove();
        if (!/\.xml$/i.test(archivo.name)) {
            this.mostrarError("Selecciona un archivo con extensión .xml.");
            return;
        }

        const lector = new FileReader();
        this.selector.disabled = true;
        lector.onload = () => {
            try {
                this.xml = $.parseXML(lector.result);
                this.procesarXML();
            } catch {
                this.xml = undefined;
                this.mostrarError("No se ha podido procesar la etapa. Selecciona un XML válido con la estructura de etapaEsquema.xml.");
            } finally {
                this.selector.disabled = false;
            }
        };
        lector.onerror = () => {
            this.selector.disabled = false;
            this.mostrarError("No se ha podido leer el archivo. Vuelve a seleccionarlo.");
        };
        lector.readAsText(archivo, "UTF-8");
    }

    procesarXML() {
        const raiz = this.xml.documentElement;
        const obligatorios = [
            "numero-etapa", "nombre-salida", "nombre-meta", "fecha",
            "longitud-etapa", "desnivel", "tiempo-ganador", "referencias > referencia",
            "salida > longitud", "salida > latitud", "salida > altitud",
            "meta > longitud", "meta > latitud", "meta > altitud",
            "clasificados-etapa > clasificado", "clasificados-general > clasificado",
            "clasificados-equipos > equipo", "galeria-fotos > foto",
            "galeria-videos > video", "galeria-podcasts > podcast"
        ];
        if (raiz.localName !== "etapa" || raiz.namespaceURI !== "http://www.uniovi.es" ||
            obligatorios.some(selector => !this.texto(selector))) {
            throw new Error("El XML no contiene los datos de la etapa.");
        }

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        this.cargadorKML = new CargadorKML("xml/etapa.kml");
        this.cargadorKML.leerArchivoKML();
        this.limpiarSelector();
    }

    texto(selector) {
        return $(this.xml.documentElement).find(selector).first().text().trim();
    }

    actualizarTitulo() {
        this.principal.children("h2").text("Etapa " + this.texto("numero-etapa") + ": " +
            this.texto("nombre-salida") + " a " + this.texto("nombre-meta") +
            " (" + this.texto("fecha") + ")");
    }

    crearSeccion(titulo) {
        return $("<section>").append($("<h3>").text(titulo));
    }

    coordenadas(lugar) {
        return "longitud " + this.texto(lugar + " > longitud") + "°, latitud " +
            this.texto(lugar + " > latitud") + "°, altitud " +
            this.texto(lugar + " > altitud") + " m";
    }

    formatearTiempo(duracion) {
        const partes = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(duracion);
        if (!partes || !partes.slice(1).some(parte => parte !== undefined)) {
            return duracion;
        }
        return partes.slice(1).map((valor, indice) =>
            valor === undefined ? "" : valor + [" h", " min", " s"][indice]
        ).filter(Boolean).join(" ");
    }

    generarInformacionGeneral() {
        const seccion = this.crearSeccion("Datos");
        const lista = $("<ul>");
        const datos = [
            "Longitud: " + this.texto("longitud-etapa") + " " +
                $(this.xml).find("longitud-etapa").attr("unidades"),
            "Desnivel: " + this.texto("desnivel") + " " +
                $(this.xml).find("desnivel").attr("unidades"),
            "Coordenadas de la salida: " + this.coordenadas("salida"),
            "Coordenadas de la meta: " + this.coordenadas("meta"),
            "Tiempo del ganador: " + this.formatearTiempo(this.texto("tiempo-ganador"))
        ];
        for (const dato of datos) {
            lista.append($("<li>").text(dato));
        }
        seccion.append(lista, $("<h4>").text("Referencias"));
        const referencias = $("<ul>");
        $(this.xml).find("referencias > referencia").each((indice, referencia) => {
            const direccion = referencia.textContent.trim();
            if (/^https?:\/\//i.test(direccion)) {
                referencias.append($("<li>").append($("<a>").attr({
                    href: direccion,
                    target: "_blank",
                    rel: "noopener noreferrer"
                }).text(direccion)));
            }
        });
        seccion.append(referencias);
        this.principal.children("h2").after(seccion);
    }

    generarClasificaciones() {
        const seccion = this.crearSeccion("Clasificaciones");
        const clasificaciones = [
            ["Etapa", "clasificados-etapa > clasificado"],
            ["General", "clasificados-general > clasificado"],
            ["General por equipos", "clasificados-equipos > equipo"]
        ];
        for (const [titulo, selector] of clasificaciones) {
            const lista = $("<ol>");
            $(this.xml).find(selector).each((indice, participante) => {
                const diferencia = participante.getAttribute("dif");
                const texto = participante.textContent.trim() +
                    (diferencia ? " (+" + this.formatearTiempo(diferencia) + ")" : "");
                lista.append($("<li>").text(texto));
            });
            seccion.append($("<h4>").text(titulo), lista);
        }
        this.principal.append(seccion);
    }

    generarMultimedia() {
        const seccion = this.crearSeccion("Multimedia");
        const grupos = [
            ["galeria-fotos > foto", "img"],
            ["galeria-videos > video", "video"],
            ["galeria-podcasts > podcast", "audio"]
        ];
        for (const [selector, etiqueta] of grupos) {
            $(this.xml).find(selector).each((indice, recurso) => {
                const ruta = recurso.textContent.trim();
                if (!/^multimedia\/[\w.-]+$/.test(ruta)) {
                    return;
                }
                const elemento = document.createElement(etiqueta);
                elemento.setAttribute("src", ruta);
                if (etiqueta === "img") {
                    elemento.alt = "Fotografía " + (indice + 1) + " de la etapa " + this.texto("numero-etapa");
                } else {
                    elemento.controls = true;
                    elemento.preload = "metadata";
                    elemento.setAttribute("aria-label", (etiqueta === "video" ? "Vídeo " : "Podcast ") +
                        (indice + 1) + " de la etapa");
                    elemento.appendChild(document.createTextNode("Tu navegador no puede reproducir este recurso. "));
                    $(elemento).append($("<a>").attr("href", ruta).text("Descargar archivo"));
                    elemento.addEventListener("error", () => {
                        $(elemento).after($("<p>").attr("role", "status")
                            .text("No se ha podido cargar el archivo multimedia: " + ruta));
                    }, { once: true });
                }
                seccion.append(elemento);
            });
        }
        this.principal.append(seccion);
    }

    generarAltimetria() {
        this.principal.append(this.crearSeccion("Altimetría").append($("<img>").attr({
            src: "xml/altimetria.svg",
            alt: "Perfil de altimetría de la etapa: altitud en metros según la distancia en kilómetros"
        })));
    }

    limpiarSelector() {
        this.principal.find('label[for="archivoXML"]').remove();
        this.selector.remove();
        this.aviso.remove();
    }

    mostrarError(mensaje) {
        this.aviso.attr("role", "alert").text(mensaje);
        this.principal.append(this.aviso);
    }
}

class CargadorKML {
    ruta_kml;
    xml;
    puntos_kml = [];
    salida;
    mapa;
    recorrido;
    seccion;
    estado;
    observador;

    constructor(ruta_kml) {
        this.ruta_kml = ruta_kml;
        this.seccion = $("<section>").appendTo("main");
        this.estado = $("<p>").attr("role", "status").text("Cargando el recorrido de la etapa…")
            .appendTo(this.seccion);
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);
            if (!respuesta.ok) {
                throw new Error("No se ha podido leer " + this.ruta_kml + " (HTTP " + respuesta.status + ").");
            }
            this.xml = new DOMParser().parseFromString(await respuesta.text(), "application/xml");
            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            this.estado.attr("role", "alert").text("No se ha podido mostrar el mapa. " + error.message +
                " Abre la página desde un servidor HTTP y comprueba la conexión.");
        }
    }

    procesarArchivoKML() {
        const espacio = "http://www.opengis.net/kml/2.2";
        if (this.xml.querySelector("parsererror") || this.xml.documentElement.localName !== "kml" ||
            this.xml.documentElement.namespaceURI !== espacio) {
            throw new Error("El archivo no contiene un KML válido.");
        }
        const coordenadas = (elemento) => {
            const texto = elemento?.getElementsByTagNameNS(espacio, "coordinates")[0]?.textContent.trim();
            if (!texto) throw new Error("Faltan coordenadas en el KML.");
            return texto.split(/\s+/).map(tupla => {
                const valores = tupla.split(",");
                const longitud = Number(valores[0]);
                const latitud = Number(valores[1]);
                if (valores.length < 2 || !valores[0].trim() || !valores[1].trim() ||
                    !Number.isFinite(longitud) || !Number.isFinite(latitud) ||
                    Math.abs(longitud) > 180 || Math.abs(latitud) > 90) {
                    throw new Error("El KML contiene coordenadas incorrectas.");
                }
                // KML usa longitud,latitud,altitud; Leaflet recibe latitud,longitud.
                return [latitud, longitud];
            });
        };
        const linea = this.xml.getElementsByTagNameNS(espacio, "LineString")[0];
        this.puntos_kml = coordenadas(linea);
        if (this.puntos_kml.length < 2) throw new Error("El recorrido necesita al menos dos puntos.");
        const inicio = Array.from(this.xml.getElementsByTagNameNS(espacio, "Placemark"))
            .find(punto => punto.getElementsByTagNameNS(espacio, "name")[0]?.textContent.trim() === "Salida");
        this.salida = coordenadas(inicio?.getElementsByTagNameNS(espacio, "Point")[0])[0];
    }

    insertarCapaKML() {
        this.seccion.prepend($("<h3>").text("Mapa dinámico"));
        if (typeof L === "undefined") throw new Error("No se ha podido cargar Leaflet.");
        const contenedor = $("<div>").attr({
            role: "region", "aria-label": "Mapa del recorrido de la etapa, con salida en Falset"
        }).appendTo(this.seccion)[0];
        this.mapa = L.map(contenedor);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).on("tileerror", () => {
            this.estado.text("No se ha podido cargar parte del mapa base. El recorrido y la salida siguen disponibles.");
        }).addTo(this.mapa);
        this.recorrido = L.polyline(this.puntos_kml, { color: "#a80000", weight: 4 }).addTo(this.mapa);
        L.marker(this.salida, { title: "Salida de la etapa: Falset", alt: "Salida de la etapa: Falset" })
            .addTo(this.mapa).bindPopup("Salida de la etapa: Falset");
        // Límites simétricos: se ve todo el recorrido manteniendo el centro en la salida.
        this.centrarRecorrido();
        this.observador = new ResizeObserver(() => {
            this.mapa.invalidateSize({ pan: false });
            this.centrarRecorrido();
        });
        this.observador.observe(contenedor);
        this.estado.text("Recorrido de la etapa y marcador de salida en Falset. Arrastra para desplazarte y usa + y − para ampliar o reducir el mapa. Con el foco en el mapa puedes usar las flechas y las teclas + y −.");
    }

    centrarRecorrido() {
        const limites = this.recorrido.getBounds();
        const latitud = Math.max(Math.abs(limites.getNorth() - this.salida[0]),
            Math.abs(limites.getSouth() - this.salida[0]));
        const longitud = Math.max(Math.abs(limites.getEast() - this.salida[1]),
            Math.abs(limites.getWest() - this.salida[1]));
        const encuadre = L.latLngBounds(
            [this.salida[0] - latitud, this.salida[1] - longitud],
            [this.salida[0] + latitud, this.salida[1] + longitud]
        );
        const zoom = this.mapa.getBoundsZoom(encuadre, false, L.point(32, 32));
        this.mapa.setView(this.salida, Math.min(zoom, 16), { animate: false });
    }
}

const etapa = new Etapa();

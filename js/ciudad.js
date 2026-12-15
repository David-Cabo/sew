class Ciudad{
    nombre;
    pais;
    gentilicio;
    poblacion;
    coordenadas;
    latitud;
    longitud;
    meteorologia;
    seccionMeteorologia;

    constructor(nombre, pais, gentilicio){
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
    }

    rellenarAtributos(poblacion, coordenadas, latitud, longitud){
        this.poblacion = poblacion;
        this.coordenadas = coordenadas;
        this.latitud = latitud;
        this.longitud = longitud;
    }

    getCiudad(){
        return this.nombre;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        return "<ul><li>Gentilicio: " + this.gentilicio +
            "</li><li>Población: " + this.poblacion + "</li></ul>";
    }

    escribeCoordenadas(){
        const coords = document.createElement("p");
        coords.textContent = "Coordenadas: " + this.coordenadas;
        document.querySelector("main > section").appendChild(coords);
    }

    getMeteorologia() {
        if (!this.seccionMeteorologia) {
            this.seccionMeteorologia = $("<section>").appendTo("main");
        }
        this.seccionMeteorologia.empty().append($("<h3>").text(
            "El tiempo meteorológico hoy (" + new Date().toLocaleDateString("en-GB", {
                timeZone: "Europe/Madrid"
            }) + ")"
        ));
        const estado = $("<p>").attr("role", "status").appendTo(this.seccionMeteorologia);
        if (!configuracion.openWeatherMap.trim()) {
            estado.text("El tiempo no está disponible: falta configurar la clave de OpenWeatherMap.");
            return;
        }
        this.seccionMeteorologia.append($("<p>").text("Condiciones actuales en " + this.nombre + "."));
        estado.text("Consultando el tiempo en OpenWeatherMap…");
        return $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                appid: configuracion.openWeatherMap.trim(),
                mode: "xml",
                units: "metric",
                lang: "es"
            },
            timeout: 15000,
            success: (xml) => {
                try {
                    this.procesarXML(xml);
                    this.mostrarMeteorologia();
                    estado.remove();
                } catch (error) {
                    estado.attr("role", "alert").text("OpenWeatherMap ha devuelto una respuesta XML no válida.");
                }
            },
            error: (respuesta) => {
                const mensaje = respuesta.status === 401
                    ? "La clave de OpenWeatherMap no es válida o todavía no está activada."
                    : respuesta.status === 429
                        ? "Se ha alcanzado el límite de consultas de OpenWeatherMap. Inténtalo más tarde."
                        : "No se ha podido consultar el tiempo. Comprueba la conexión y recarga la página.";
                estado.attr("role", "alert").text(mensaje);
            }
        });
    }

    procesarXML(xml) {
        const datos = $(xml);
        if (!datos.find("current").length || datos.find("parsererror").length) {
            throw new Error("Respuesta meteorológica no válida.");
        }
        const valor = (selector, atributo, unidad = "") => {
            const contenido = datos.find(selector).attr(atributo);
            return contenido !== undefined && contenido !== "" && Number.isFinite(Number(contenido))
                ? Number(contenido).toLocaleString("es-ES") + unidad : "No disponible";
        };
        const hora = (atributo) => {
            const texto = datos.find("city > sun").attr(atributo);
            if (!texto) return "No disponible";
            // OpenWeatherMap devuelve horas UTC, aunque el XML puede omitir la Z.
            const fecha = new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(texto) ? texto : texto + "Z");
            return Number.isNaN(fecha.getTime()) ? "No disponible" : fecha.toLocaleTimeString("es-ES", {
                timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit"
            });
        };
        this.meteorologia = {
            temperatura: valor("temperature", "value", " °C"),
            sensacion: valor("feels_like", "value", " °C"),
            humedad: valor("humidity", "value", " %"),
            presion: valor("pressure", "value", " hPa"),
            velocidad: valor("wind > speed", "value", " m/s"),
            direccion: valor("wind > direction", "value", "°"),
            salida: hora("rise"),
            puesta: hora("set"),
            icono: datos.find("weather").attr("icon") || "",
            descripcion: datos.find("weather").attr("value") || "Condiciones meteorológicas actuales"
        };
    }

    mostrarMeteorologia() {
        const tiempo = this.meteorologia;
        if (/^\d{2}[dn]$/.test(tiempo.icono)) {
            $("<img>").attr({
                src: "https://openweathermap.org/img/wn/" + tiempo.icono + "@2x.png",
                alt: tiempo.descripcion,
                width: 100,
                height: 100
            }).insertAfter(this.seccionMeteorologia.children("h3"));
        }
        const lista = $("<ul>");
        for (const [nombre, valor] of [
            ["Temperatura actual", tiempo.temperatura],
            ["Sensación térmica", tiempo.sensacion],
            ["Humedad", tiempo.humedad],
            ["Presión atmosférica", tiempo.presion],
            ["Velocidad del viento", tiempo.velocidad],
            ["Dirección del viento (desde el norte)", tiempo.direccion],
            ["Salida del sol (hora de Falset)", tiempo.salida],
            ["Puesta del sol (hora de Falset)", tiempo.puesta]
        ]) {
            lista.append($("<li>").text(nombre + ": " + valor));
        }
        this.seccionMeteorologia.append(lista);
        this.seccionMeteorologia.append($("<p>").append(
            $("<a>").attr("href", "https://openweathermap.org/").text("Datos de OpenWeatherMap")
        ));
    }
}

const ciudad = new Ciudad("Falset", "España", "falsetense");
ciudad.rellenarAtributos("2.890 habitantes (2025)", "41.14619° N, 0.82008° E", 41.14619, 0.82008);

const seccionCiudad = document.createElement("section");
const tituloCiudad = document.createElement("h3");
tituloCiudad.textContent = ciudad.getCiudad() + " - " + ciudad.getPais();
seccionCiudad.appendChild(tituloCiudad);
seccionCiudad.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());
document.querySelector("main > h2").insertAdjacentElement("afterend", seccionCiudad);
ciudad.escribeCoordenadas();
ciudad.getMeteorologia();

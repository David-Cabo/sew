class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.noticias = [];
        this.seccion = document.createElement("section");
        const titulo = document.createElement("h2");
        titulo.textContent = "Noticias";
        this.estado = document.createElement("p");
        this.estado.setAttribute("role", "status");
        this.seccion.append(titulo, this.estado);
        // carrusel.js crea el artículo antes de ejecutarse este script con defer.
        document.querySelector("main > article").insertAdjacentElement("afterend", this.seccion);
    }

    async buscar() {
        this.seccion.querySelectorAll("article").forEach(articulo => articulo.remove());
        this.estado.setAttribute("role", "status");
        if (!configuracion.theNewsApi.trim()) {
            this.estado.textContent = "Las noticias no están disponibles: falta configurar el token de TheNewsAPI.";
            return;
        }
        this.estado.textContent = "Buscando noticias de La Vuelta 2026 y Bahrain Victorious…";
        const parametros = new URLSearchParams({
            api_token: configuracion.theNewsApi.trim(),
            search: this.busqueda,
            language: "es,en",
            limit: "3"
        });
        const controlador = new AbortController();
        const temporizador = setTimeout(() => controlador.abort(), 15000);
        try {
            const respuesta = await fetch(this.url + "?" + parametros, { signal: controlador.signal });
            if (!respuesta.ok) {
                throw new Error(respuesta.status === 401
                    ? "El token de TheNewsAPI no es válido."
                    : respuesta.status === 402 || respuesta.status === 403
                        ? "El plan de TheNewsAPI no permite esta consulta o se ha agotado su cuota."
                        : respuesta.status === 429
                            ? "Se ha alcanzado el límite de consultas de TheNewsAPI. Inténtalo más tarde."
                            : "TheNewsAPI no ha podido completar la consulta.");
            }
            const datos = await respuesta.json();
            this.procesarInformacion(datos);
            this.mostrarNoticias();
        } catch (error) {
            this.estado.setAttribute("role", "alert");
            this.estado.textContent = error.name === "AbortError"
                ? "TheNewsAPI ha tardado demasiado en responder. Recarga la página para intentarlo de nuevo."
                : error instanceof TypeError || error instanceof SyntaxError
                    ? "No se han podido cargar las noticias. Comprueba la conexión y recarga la página."
                    : error.message;
        } finally {
            clearTimeout(temporizador);
        }
    }

    procesarInformacion(datos) {
        this.noticias = [];
        if (!datos || !Array.isArray(datos.data)) {
            throw new Error("TheNewsAPI ha devuelto una respuesta sin un listado de noticias válido.");
        }
        const enlaces = new Set();
        for (const noticia of datos.data) {
            if (!noticia || typeof noticia.title !== "string" || !noticia.title.trim()) continue;
            let enlace;
            try {
                enlace = new URL(noticia.url);
            } catch (error) {
                continue;
            }
            if (!["https:", "http:"].includes(enlace.protocol) || enlaces.has(enlace.href)) continue;
            enlaces.add(enlace.href);
            this.noticias.push({
                titular: noticia.title,
                entradilla: noticia.description || noticia.snippet || "La fuente no facilita una entradilla.",
                enlace: enlace.href,
                fuente: noticia.source || enlace.hostname
            });
        }
    }

    mostrarNoticias() {
        this.estado.textContent = this.noticias.length
            ? "Noticias sobre La Vuelta 2026 y Bahrain Victorious. Servicio: TheNewsAPI."
            : "No se han encontrado noticias sobre La Vuelta 2026 y Bahrain Victorious para esta búsqueda.";
        for (const noticia of this.noticias) {
            const articulo = document.createElement("article");
            const titulo = document.createElement("h3");
            titulo.textContent = noticia.titular;
            const entradilla = document.createElement("p");
            entradilla.textContent = noticia.entradilla;
            const parrafo = document.createElement("p");
            const enlace = document.createElement("a");
            enlace.href = noticia.enlace;
            enlace.textContent = "Leer noticia en " + noticia.fuente;
            parrafo.appendChild(enlace);
            articulo.append(titulo, entradilla, parrafo);
            this.seccion.appendChild(articulo);
        }
    }
}

// + exige ambos temas; | admite las distintas denominaciones de la carrera.
const noticias = new Noticias('(\"La Vuelta\" | \"Vuelta a España\" | \"Vuelta a Espana\" | \"Vuelta2026\") + 2026 + \"Bahrain Victorious\"');
noticias.buscar();

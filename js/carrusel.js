class Carrusel {
    busqueda;
    actual = 0;
    maximo = 4;
    fotografias = [];
    temporizador;
    articulo;

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.articulo = $("<article>");
        this.articulo.append($("<h2>").text("Instantáneas de LaVuelta"));
        this.articulo.append($("<p>").attr("role", "status").text("Cargando fotografías de Flickr…"));
        $("main").append(this.articulo);
    }

    // el feed público permite consultar Flickr sin una clave de API.
    getFotografias() {
        return $.getJSON(
            "https://www.flickr.com/services/feeds/photos_public.gne?jsoncallback=?",
            {
                tags: this.busqueda,
                tagmode: "all",
                format: "json"
            }
        )
            .done((datos) => {
                if (this.procesarJSONFotografias(datos)) {
                    this.mostrarFotografias();
                } else {
                    this.mostrarError("Flickr no ha devuelto cinco fotografías diferentes de LaVuelta2026.");
                }
            })
            .fail(() => {
                this.mostrarError("No se han podido cargar las fotografías de Flickr. Comprueba la conexión y recarga la página.");
            });
    }

    // se descartan entradas sin imagen y fotografías repetidas.
    procesarJSONFotografias(datos) {
        this.fotografias = [];
        const direcciones = new Set();

        for (const foto of datos.items || []) {
            if (!foto.media || !foto.media.m) {
                continue;
            }

            // El sufijo z solicita 640 píxeles en el borde más largo.
            const direccion = foto.media.m.replace(/_m\.(jpg|jpeg|png)$/i, "_z.$1");
            if (direcciones.has(direccion)) {
                continue;
            }

            direcciones.add(direccion);
            this.fotografias.push({
                url: direccion,
                titulo: (foto.title || "").trim() || "Fotografía de LaVuelta2026",
                autor: foto.author || "Autor en Flickr",
                enlace: foto.link
            });

            if (this.fotografias.length === this.maximo + 1) {
                break;
            }
        }

        return this.fotografias.length === this.maximo + 1;
    }

    // se muestra una sola imagen, inmediatamente después del h2.
    mostrarFotografias() {
        clearInterval(this.temporizador);
        this.actual = 0;
        this.articulo.children("img, p").remove();
        this.articulo.append($("<img>"));
        this.articulo.append($("<p>"));
        this.actualizarFotografia();

        // bind mantiene la instancia como contexto de ejecución.
        this.temporizador = setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = this.actual < this.maximo ? this.actual + 1 : 0;
        this.actualizarFotografia();
    }

    actualizarFotografia() {
        const foto = this.fotografias[this.actual];
        this.articulo.children("img").attr({
            src: foto.url,
            alt: foto.titulo
        });
        const enlace = $("<a>").attr("href", foto.enlace).text("Ver fotografía en Flickr");
        this.articulo.children("p").empty()
            .append(document.createTextNode("Foto " + (this.actual + 1) + " de " + (this.maximo + 1) + ". " + foto.autor + ". "))
            .append(enlace);
    }

    mostrarError(mensaje) {
        clearInterval(this.temporizador);
        this.articulo.children("img, p").remove();
        this.articulo.append($("<p>").attr("role", "alert").text(mensaje));
    }
}

const carrusel = new Carrusel("lavuelta2026");
carrusel.getFotografias();

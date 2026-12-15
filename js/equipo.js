class Ciclista {
    dorsal;
    nacionalidad;
    nacionalidad_codigo;
    nombre;
    apellidos;
    fecha_nacimiento;

    constructor(dorsal, nacionalidad, nacionalidad_codigo, nombre, apellidos, fecha_nacimiento){
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto(){
        return this.nombre + " - " + this.apellidos
    }

    getDorsal(){
        return this.dorsal;
    }

    getInformacionAdicional(){
        return this.fecha_nacimiento + ", " + this.nacionalidad
    }
}

class Equipo {
    alineacion = [];
    nombre;
    codigoUCI;
    pais;
    director;
    categoria;
    paginaWeb;

    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul><li>Gerente/director: " + this.director +
            "</li><li>Categoría: " + this.categoria + "</li></ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Ficha de " + this.nombre + " en la web oficial de La Vuelta";
        parrafo.appendChild(enlace);
        document.querySelector("main > section").appendChild(parrafo);
    }

    async leerEquipo(){
        const seccion = document.querySelector("main > section:last-of-type");
        try {
            const respuesta = await fetch("js/lavuelta.json");
            if (!respuesta.ok) {
                throw new Error("No se ha podido leer el fichero del equipo.");
            }
            const datos = await respuesta.json();
            const datosEquipo = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);
            if (!datosEquipo) {
                throw new Error("El equipo no figura en el fichero JSON.");
            }
            this.alinearCiclistas(datosEquipo);
            this.mostrarAlineacion();
        } catch (error) {
            const aviso = document.createElement("p");
            aviso.setAttribute("role", "alert");
            aviso.textContent = "No se pudo cargar la alineación. Abre el proyecto desde un servidor HTTP y vuelve a intentarlo.";
            seccion.appendChild(aviso);
            console.error(error);
        }
    }

    alinearCiclistas(datosEquipo) {
        this.alineacion = [];
        datosEquipo.corredores.forEach(corredor => {
            this.alineacion.push(new Ciclista(
                corredor.dorsal, corredor.nacionalidad, corredor.nacionalidad_codigo,
                corredor.nombre, corredor.apellidos, corredor.fecha_nacimiento
            ));
        });
        this.alineacion.sort((primero, segundo) => primero.getDorsal() - segundo.getDorsal());
    }

    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");
        seccion.querySelectorAll("article").forEach(tarjeta => tarjeta.remove());
        this.alineacion.forEach(ciclista => {
            const tarjeta = document.createElement("article");
            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();
            const imagen = document.createElement("img");
            imagen.src = "multimedia/ciclista_icono_generico.png";
            imagen.alt = "Icono genérico de un ciclista";
            imagen.width = 128;
            imagen.height = 128;
            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();
            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();
            tarjeta.append(nombre, imagen, dorsal, informacion);
            seccion.appendChild(tarjeta);
        });
    }
}

const equipo = new Equipo("Bahrain Victorious", "TBV", "Baréin");
equipo.rellenarAtributos(
    "Milan Eržen",
    "UCI WorldTeam",
    "https://www.lavuelta.es/es/equipo/TBV/bahrain-victorious"
);

const seccionEquipo = document.createElement("section");
const tituloEquipo = document.createElement("h3");
tituloEquipo.textContent = equipo.datosBasicos() + " — " + equipo.getPais();
seccionEquipo.appendChild(tituloEquipo);
seccionEquipo.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());
document.querySelector("main > h2").insertAdjacentElement("afterend", seccionEquipo);
equipo.getPaginaWeb();
equipo.leerEquipo();

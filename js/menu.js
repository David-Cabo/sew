class Menu {
    boton;
    menu;

    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        const abierto = this.menu.classList.toggle("abierto");
        this.boton.textContent = abierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", String(abierto));
        this.boton.setAttribute("aria-label", abierto ? "Cerrar menú de navegación" : "Abrir menú de navegación");
    }
}

const menu = new Menu();

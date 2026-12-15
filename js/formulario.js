class Formulario {
    puntuacion;
    dureza;
    descripcion;
    usuario;
    formulario;
    resultado;

    constructor() {
        this.puntuacion = 0;
        this.formulario = document.querySelector("main form");
        this.resultado = null;
        this.formulario.querySelector('button[type="submit"]').addEventListener("click", this.analizar.bind(this));
        this.formulario.addEventListener("submit", this.analizar.bind(this));
        this.formulario.querySelectorAll('input[type="checkbox"][name="hitos"]').forEach(casilla => {
            casilla.addEventListener("change", () => {
                if (casilla.checked) {
                    this.formulario.querySelectorAll('input[name="hitos"]').forEach(otra => {
                        if (otra !== casilla) otra.checked = false;
                    });
                }
            });
        });
    }

    analizar(event) {
        event.preventDefault();
        this.formulario = event.target.closest("form");
        if (!this.formulario.reportValidity()) return;
        this.puntuacion = 0;
        const valor = nombre => this.formulario.querySelector('[name="' + nombre + '"]').value;
        const tipo = this.formulario.querySelector('input[name="tipo-etapa"]:checked');
        const hitos = this.formulario.querySelector('input[name="hitos"]:checked');
        const aciertos = [
            Number(valor("numero")) === 5,
            valor("fecha") === "2026-08-26",
            valor("salida") === "Falset - Costa Daurada",
            valor("llegada") === "Roquetes - Terres de l'Ebre",
            tipo !== null && tipo.value === "ondulada",
            hitos !== null && hitos.value === "puerto-sprint-bonificado",
            Number(valor("longitud")) === 173.3,
            Number(valor("desnivel")) === 1689
        ];
        aciertos.forEach(correcta => {
            if (correcta) this.puntuacion++;
        });
        this.dureza = valor("dureza");
        this.descripcion = valor("descripcion");
        this.usuario = valor("participante");
        this.calificar();
    }

    calificar() {
        if (!this.resultado) {
            this.resultado = document.createElement("p");
            this.resultado.setAttribute("role", "status");
            this.formulario.insertAdjacentElement("afterend", this.resultado);
        }
        this.resultado.textContent = this.usuario + ", has obtenido " + this.puntuacion +
            " puntos de 8. La dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción es: " + this.descripcion;
    }
}

const formulario = new Formulario();

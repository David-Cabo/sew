class Buscador {
    entrada;

    constructor() {
        this.entrada = document.querySelector('search input[type="search"]');
        document.querySelector("search label img").addEventListener("click", this.buscar.bind(this));
        this.entrada.addEventListener("keydown", evento => {
            if (evento.key === "Enter") {
                evento.preventDefault();
                this.buscar();
            }
        });
        this.entrada.addEventListener("input", () => {
            if (!this.entrada.value.trim()) this.limpiar_busqueda();
        });
    }

    buscar() {
        this.limpiar_busqueda();
        const resultados = [];
        const texto_buscar = this.entrada.value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (!texto_buscar) return;
        const expresion = new RegExp(texto_buscar, "gi");
        const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: nodo => nodo.parentElement.closest("script, style, search, textarea, select, button, [hidden]")
                ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });
        let nodo = recorrido.nextNode();
        while (nodo) {
            expresion.lastIndex = 0;
            if (expresion.test(nodo.textContent)) resultados.push(nodo);
            nodo = recorrido.nextNode();
        }
        resultados.forEach(node => {
            const partes = node.textContent.split(new RegExp(`(${texto_buscar})`, 'gi'));
            node.replaceWith(...partes.map((parte, indice) => {
                if (indice % 2 === 0) return document.createTextNode(parte);
                const marca = document.createElement('mark');
                marca.textContent = parte;
                return marca;
            }));
        });
    }

    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();

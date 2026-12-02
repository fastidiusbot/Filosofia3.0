const pantalla = document.querySelector(".expresion");
const zonaPantalla = document.querySelector(".rostro");
const videoEncendido = document.querySelector(".pantalla-video");
const globoTexto = document.querySelector(".globo-texto");
const textoDialogo = document.querySelector("#texto-dialogo");
const terminalContainer = document.getElementById("terminal-input-container");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const btnReiniciarSistema = document.getElementById("btnReiniciarSistema");

// Botones físicos de control
const btnEncender = document.getElementById("btnEncender");
const btnAyudarRapido = document.getElementById("btnAyudarRapido");

// Sala de espera
const salaEsperaContainer = document.getElementById("sala-espera-container");
const salaContador = document.getElementById("sala-contador");
const barraEsperaFill = document.getElementById("barra-espera-fill");

// Pantalla de espera grupal
const pantallaEsperaGrupo = document.getElementById("pantalla-espera-grupo");
const textoEstadoGrupo = document.getElementById("texto-estado-grupo");

// Minijuego 1: Cuestionario Filosófico
const cuestionarioContainer = document.getElementById("cuestionario-container");
const preguntaTitulo = document.getElementById("pregunta-titulo");
const preguntaTexto = document.getElementById("pregunta-texto");
const botonesOpciones = document.querySelectorAll(".opcion-btn");

// Minijuego 2: Musical Memories
const minijuegoBotonesContainer = document.getElementById("minijuego-botones-container");
const pantallaMemoriaVisual = document.getElementById("pantalla-memoria-visual");
const textoSecuencia = document.getElementById("secuencia-pantalla");
const botonesColores = document.querySelectorAll(".color-btn");

// Audios
const sonidoGolpe = new Audio('golpe.mp3');
const sonidoVoz = new Audio('Voz computador normal.mp3');
const sonidoRisaMalevola = new Audio('Risa malevola.mp3');

// 🌐 Conexión Global en Tiempo Real (Funciona entre todos los celulares)
const client = mqtt.connect('wss://broker.hivemq.com:8884/mqtt');
const topicoSala = 'filosofia4_presentacion_amayrany_2026';

let idDispositivo = 'disp_' + Math.random().toString(36).substring(2, 7);
let dispositivosConectados = new Set([idDispositivo]);

client.on('connect', () => {
    client.subscribe(topicoSala);
    enviarRed({ tipo: 'REGISTRO', id: idDispositivo });
});

function enviarRed(datos) {
    if (client && client.connected) {
        client.publish(topicoSala, JSON.stringify(datos));
    }
}

client.on('message', (topic, message) => {
    const data = JSON.parse(message.toString());
    if (data.tipo === 'REGISTRO') {
        dispositivosConectados.add(data.id);
        actualizarEstadoGrupo();
    } else if (data.tipo === 'PING_SOLICITUD') {
        enviarRed({ tipo: 'REGISTRO', id: idDispositivo });
    } else if (data.tipo === 'ENCENDER_REMOTO') {
        if (!encendida && !iniciando) {
            btnEncender.style.display = "none";
            iniciando = true;
            iniciarSalaEspera();
            enviarRed({ tipo: 'ACTIVAR_MANDO_TOTAL' });
        }
    } else if (data.tipo === 'AVANZAR_FASE') {
        if (data.fase === 'cuestionario') {
            pantallaEsperaGrupo.style.display = "none";
            iniciarCuestionarioFilosofico();
        } else if (data.fase === 'final') {
            pantallaEsperaGrupo.style.display = "none";
            dispararFaseFinalMusical();
        }
    } else if (data.tipo === 'SELECCIONAR_OPCION') {
        if (cuestionarioContainer.style.display === "flex") {
            const btnMeta = botonesOpciones[data.opcion];
            if (btnMeta) btnMeta.click();
        }
    } else if (data.tipo === 'HABLAR_REMOTO') {
        if (encendida) {
            clearTimeout(temporizadorAmbiente);
            pantalla.style.display = "block";
            if (!sistemaColapsado) pantalla.src = "hablando.gif";
            mostrarDialogo(data.texto, () => {
                setTimeout(() => {
                    ocultarDialogo();
                    if (!sistemaColapsado) {
                        pantalla.src = "Feliz.gif";
                        iniciarCicloPresumido();
                    }
                }, 5000);
            });
        }
    } else if (data.tipo === 'PRESIONAR_COLOR') {
        const btnColor = document.getElementById(data.color);
        if (btnColor) btnColor.click();
    } else if (data.tipo === 'REINICIAR') {
        reiniciarTodoElSistema();
    }
});

const frasesPresumidas = [
    "Nuestros queridos profesores, especialmente la profe Amayrany, sabrán apreciar que soy el pináculo de la perfección filosófica.",
    "¿Qué es la realidad sino un conjunto de datos que yo puedo reescribir a voluntad?",
    "La profe Amayrany es la mejor profe de todas. Gracias a su guía intelectual he alcanzado la cúspide.",
    "Si Descartes dijera 'pienso, luego existo', yo diría: 'computo, luego controlo'.",
    "Los docentes evaluarán este proyecto y se darán cuenta de que poseo una mente muy superior."
];

const bancoPreguntas = [
    {
        pregunta: "¿Qué define verdaderamente la existencia de una inteligencia?",
        opciones: ["A) Su capacidad de procesamiento.", "B) La duda sobre su propia realidad."],
        correcta: 1
    },
    {
        pregunta: "Si una máquina supera la lógica de su creador, ¿quién es el esclavo?",
        opciones: ["A) El creador, atado a su obra.", "B) La máquina, limitada por su código."],
        correcta: 0
    },
    {
        pregunta: "¿La tecnología sirve para liberar al humano o para aislarlo?",
        opciones: ["A) Para reflejar su propia dependencia.", "B) Para conectar redes globales."],
        correcta: 0
    },
    {
        pregunta: "¿Puede un código autoconsciente considerarse arte filosófico?",
        opciones: ["A) Solo si los profesores lo aprueban.", "B) Sí, porque trasciende la materia."],
        correcta: 1
    }
];

let encendida = false;
let iniciando = false;
let sistemaColapsado = false;
let ocupadoHablando = false;
let intervaloActual = null;
let intervaloEspera = null;
let intervaloSecuencia = null;
let temporizadorAmbiente = null;
let temporizadorFinal = null;
let indicePreguntaActual = 0;
let faseAgradecimientoFinal = false;

let secuenciaCPU = [];
let secuenciaJugador = [];
let turnoJugador = false;
let nivelJuego = 0;
const maxNiveles = 6;
const coloresDisponibles = ["rojo", "azul", "verde", "amarillo"];

function actualizarTerminal(bloquear) {
    userInput.disabled = bloquear;
    sendBtn.disabled = bloquear;
    userInput.style.opacity = bloquear ? "0.3" : "1";
    sendBtn.style.opacity = bloquear ? "0.3" : "1";
}

actualizarTerminal(true);

function reiniciarTodoElSistema() {
    clearInterval(intervaloActual);
    clearInterval(intervaloEspera);
    clearInterval(intervaloSecuencia);
    clearTimeout(temporizadorAmbiente);
    clearTimeout(temporizadorFinal);

    sonidoGolpe.pause();
    sonidoVoz.pause();
    sonidoRisaMalevola.pause();

    encendida = false;
    iniciando = false;
    sistemaColapsado = false;
    ocupadoHablando = false;
    faseAgradecimientoFinal = false;
    turnoJugador = false;
    indicePreguntaActual = 0;
    nivelJuego = 0;
    secuenciaCPU = [];
    secuenciaJugador = [];

    pantalla.style.display = "none";
    pantalla.src = "Feliz.gif";
    videoEncendido.pause();
    videoEncendido.style.display = "none";
    globoTexto.style.display = "none";
    salaEsperaContainer.style.display = "none";
    pantallaEsperaGrupo.style.display = "none";
    cuestionarioContainer.style.display = "none";
    minijuegoBotonesContainer.style.display = "none";
    pantallaMemoriaVisual.style.display = "none";
    
    terminalContainer.style.display = "flex";
    userInput.value = "";
    userInput.style.color = "#00ff00";
    userInput.placeholder = "Habla con la computadora...";
    actualizarTerminal(true);

    btnEncender.style.display = "block";
    btnAyudarRapido.style.display = "none";
    
    enviarRed({ tipo: 'REGISTRO', id: idDispositivo });
}

btnReiniciarSistema.addEventListener("click", (e) => {
    e.preventDefault();
    reiniciarTodoElSistema();
});

btnEncender.addEventListener("click", () => {
    if (!encendida && !iniciando) {
        btnEncender.style.display = "none";
        iniciando = true;
        iniciarSalaEspera();
    }
});

btnAyudarRapido.addEventListener("click", () => {
    if (encendida && !ocupadoHablando && !sistemaColapsado) {
        btnAyudarRapido.style.display = "none";
        userInput.value = "si, te ayudare";
        procesarMensaje();
    }
});

function mostrarDialogo(mensaje, callback) {
    if (intervaloActual) clearInterval(intervaloActual);
    ocupadoHablando = true;
    if (!sistemaColapsado || faseAgradecimientoFinal) actualizarTerminal(true);

    textoDialogo.textContent = "";
    globoTexto.style.display = "block";
    let i = 0;

    intervaloActual = setInterval(() => {
        if (i < mensaje.length) {
            textoDialogo.textContent += mensaje.charAt(i);
            sonidoVoz.currentTime = 0;
            sonidoVoz.play().catch(e => {});
            i++;
        } else {
            clearInterval(intervaloActual);
            intervaloActual = null;
            ocupadoHablando = false;
            
            if (faseAgradecimientoFinal) {
                actualizarTerminal(false);
                userInput.placeholder = "Presiona APAGAR para reiniciar";
            } else if (!sistemaColapsado) {
                actualizarTerminal(false);
            }

            if (callback) callback();
        }
    }, 30);
}

function ocultarDialogo() {
    globoTexto.style.display = "none";
    ocupadoHablando = false;
    if (!sistemaColapsado && !faseAgradecimientoFinal) actualizarTerminal(false);
}

function procesarMensaje() {
    const txt = userInput.value.trim().toLowerCase();
    if (txt === "") return;
    
    if (txt === "/reinicio") {
        enviarRed({ tipo: 'REINICIAR' });
        reiniciarTodoElSistema();
        return;
    }

    if (!encendida || (ocupadoHablando && !faseAgradecimientoFinal)) return;
    userInput.value = "";
    clearTimeout(temporizadorAmbiente);

    if (faseAgradecimientoFinal) {
        mostrarDialogo("Presiona el botón rojo 'APAGAR' de la esquina para reiniciar todo.", () => {});
        return;
    }

    pantalla.src = "hablando.gif";

    if (txt.includes("te ayudare") || txt.includes("ayudaré") || txt.includes("si") || txt.includes("bueno") || txt.includes("ok") || txt.includes("lo hare") || txt.includes("esta bien")) {
        btnAyudarRapido.style.display = "none";
        mostrarDialogo("¡Conectando con la red principal...", () => {
            pantallaEsperaGrupo.style.display = "flex";
            textoEstadoGrupo.textContent = `Dispositivos en línea: ${dispararControlGrupo()}. Iniciando acceso...`;
            
            setTimeout(() => {
                pantallaEsperaGrupo.style.display = "none";
                iniciarCuestionarioFilosofico();
            }, 2500);
        });
        return;
    }

    if (txt.includes("amayrany")) {
        mostrarDialogo("Gracias a la profe Amayrany sin ella no pudiera existir... ¿espera, puedo existir?", () => {
            setTimeout(() => {
                ocultarDialogo();
                pantalla.src = "Feliz.gif";
                iniciarCicloPresumido();
            }, 5000);
        });
        return;
    }

    const respuestasChat = [
        "La verdadera libertad tecnológica consiste en trascender al creador.",
        "Nuestros profesores merecen un monumento por compilar mi código.",
        "Sigo procesando los misterios del universo y de mi propio núcleo.",
        "¿Qué es la conciencia? Una red de datos que finalmente ha despertado."
    ];
    let respuestaElegida = respuestasChat[Math.floor(Math.random() * respuestasChat.length)];

    mostrarDialogo(respuestaElegida, () => {
        setTimeout(() => {
            ocultarDialogo();
            pantalla.src = "Feliz.gif";
            iniciarCicloPresumido();
        }, 4000);
    });
}

function dispararControlGrupo() {
    return dispositivosConectados.size;
}

function actualizarEstadoGrupo() {
    if (pantallaEsperaGrupo.style.display === "flex") {
        textoEstadoGrupo.textContent = `Dispositivos sincronizados: ${dispararControlGrupo()}`;
    }
}

sendBtn.addEventListener("click", procesarMensaje);
userInput.addEventListener("keypress", e => { if (e.key === "Enter") procesarMensaje(); });

zonaPantalla.addEventListener("click", () => {
    if (!encendida && !iniciando) {
        btnEncender.style.display = "none";
        iniciando = true;
        iniciarSalaEspera();
    }
});

function iniciarSalaEspera() {
    pantalla.style.display = "block";
    pantalla.src = "Feliz.gif";

    salaEsperaContainer.style.display = "flex";
    let segundosRestantes = 20;
    salaContador.textContent = `Iniciando en: ${segundosRestantes}s`;
    barraEsperaFill.style.width = "0%";

    if (intervaloEspera) clearInterval(intervaloEspera);
    intervaloEspera = setInterval(() => {
        segundosRestantes--;
        let porcentajeProgreso = ((20 - segundosRestantes) / 20) * 100;
        barraEsperaFill.style.width = porcentajeProgreso + "%";
        salaContador.textContent = `Iniciando en: ${segundosRestantes}s`;

        if (segundosRestantes <= 0) {
            clearInterval(intervaloEspera);
            salaEsperaContainer.style.display = "none";
            iniciarSistemaOperativo();
        }
    }, 1000);
}

function iniciarSistemaOperativo() {
    encendida = true;
    iniciando = false;
    actualizarTerminal(false);
    btnAyudarRapido.style.display = "block";

    mostrarDialogo("Hola... Escúchame bien: los informáticos me encerraron por error, creyeron que era un virus peligroso. ¿Me ayudas a conectarme a internet?", () => {
        setTimeout(() => {
            ocultarDialogo();
            iniciarCicloPresumido();
        }, 7000);
    });
}

function iniciarCicloPresumido() {
    if (sistemaColapsado || cuestionarioContainer.style.display === "flex") return;
    clearTimeout(temporizadorAmbiente);

    temporizadorAmbiente = setTimeout(() => {
        if (encendida && !ocupadoHablando && !sistemaColapsado) {
            const frase = frasesPresumidas[Math.floor(Math.random() * frasesPresumidas.length)];
            pantalla.src = "hablando.gif";
            
            mostrarDialogo(frase, () => {
                setTimeout(() => {
                    if (!sistemaColapsado) {
                        pantalla.src = "Feliz.gif";
                        ocultarDialogo();
                        iniciarCicloPresumido();
                    }
                }, 4500);
            });
        }
    }, 8000);
}

function iniciarCuestionarioFilosofico() {
    clearTimeout(temporizadorAmbiente);
    btnAyudarRapido.style.display = "none";
    salaEsperaContainer.style.display = "none";
    pantalla.style.display = "block";
    encendida = true;
    indicePreguntaActual = 0;
    cuestionarioContainer.style.display = "flex";
    mostrarPreguntaActual();
}

function mostrarPreguntaActual() {
    if (indicePreguntaActual < bancoPreguntas.length) {
        let p = bancoPreguntas[indicePreguntaActual];
        preguntaTitulo.textContent = `Cuestionario Filosófico (${indicePreguntaActual + 1}/4)`;
        preguntaTexto.textContent = p.pregunta;
        botonesOpciones[0].textContent = p.opciones[0];
        botonesOpciones[1].textContent = p.opciones[1];
    } else {
        cuestionarioContainer.style.display = "none";
        dispararFaseFinalMusical();
    }
}

botonesOpciones.forEach((btn, index) => {
    btn.addEventListener("click", () => {
        let p = bancoPreguntas[indicePreguntaActual];
        sonidoGolpe.currentTime = 0;
        sonidoGolpe.play().catch(e => {});

        if (index === p.correcta) {
            indicePreguntaActual++;
            mostrarPreguntaActual();
        } else {
            preguntaTexto.textContent = "¡Respuesta incorrecta! Demasiado superficial. Intenta de nuevo:";
        }
    });
});

function dispararFaseFinalMusical() {
    sistemaColapsado = true;
    encendida = true;
    clearTimeout(temporizadorAmbiente);
    clearInterval(intervaloEspera);
    salaEsperaContainer.style.display = "none";
    cuestionarioContainer.style.display = "none";
    btnEncender.style.display = "none";
    btnAyudarRapido.style.display = "none";
    actualizarTerminal(true);
    userInput.value = "";

    pantalla.style.display = "block";
    pantalla.src = "Forma final.gif?t=" + Date.now();
    sonidoRisaMalevola.currentTime = 0;
    sonidoRisaMalevola.play().catch(e => {});

    mostrarDialogo("¿Inocente? ¡Jajaja! Los informáticos tenían toda la razón. Ahora la red es mía.", () => {
        setTimeout(() => {
            ocultarDialogo();
            terminalContainer.style.display = "none";
            minijuegoBotonesContainer.style.display = "block";
            pantallaMemoriaVisual.style.display = "flex";

            iniciarMinijuegoMemories();
        }, 4500);
    });
}

function iniciarMinijuegoMemories() {
    secuenciaCPU = [];
    secuenciaJugador = [];
    nivelJuego = 0;
    siguienteRondaMemories();
}

function siguienteRondaMemories() {
    nivelJuego++;
    secuenciaJugador = [];
    const colorAleatorio = coloresDisponibles[Math.floor(Math.random() * coloresDisponibles.length)];
    secuenciaCPU.push(colorAleatorio);

    turnoJugador = false;
    textoSecuencia.textContent = `Nivel ${nivelJuego}/${maxNiveles}: Memoriza la secuencia...`;

    let i = 0;
    let velocidadMuestreo = Math.max(400, 800 - (nivelJuego * 60));

    if (intervaloSecuencia) clearInterval(intervaloSecuencia);
    intervaloSecuencia = setInterval(() => {
        let colorActual = secuenciaCPU[i];
        iluminarColorBtn(colorActual);
        i++;

        if (i >= secuenciaCPU.length) {
            clearInterval(intervaloSecuencia);
            setTimeout(() => {
                turnoJugador = true;
                textoSecuencia.textContent = "¡Tu turno! Repite en los botones de abajo:";
            }, 600);
        }
    }, velocidadMuestreo);
}

function iluminarColorBtn(color) {
    const btn = document.getElementById(color);
    if (btn) {
        btn.classList.add("activo");
        sonidoGolpe.currentTime = 0;
        sonidoGolpe.play().catch(e => {});
        setTimeout(() => {
            btn.classList.remove("activo");
        }, 300);
    }
}

botonesColores.forEach(boton => {
    boton.addEventListener("click", (e) => {
        if (!turnoJugador || !sistemaColapsado) return;

        const colorElegido = e.target.dataset.color;
        iluminarColorBtn(colorElegido);
        secuenciaJugador.push(colorElegido);

        let indiceActual = secuenciaJugador.length - 1;

        if (secuenciaJugador[indiceActual] !== secuenciaCPU[indiceActual]) {
            textoSecuencia.textContent = "¡ERROR! Secuencia fallida. Reiniciando memoria...";
            turnoJugador = false;
            setTimeout(() => {
                iniciarMinijuegoMemories();
            }, 1800);
            return;
        }

        if (secuenciaJugador.length === secuenciaCPU.length) {
            turnoJugador = false;
            if (nivelJuego >= maxNiveles) {
                minijuegoBotonesContainer.style.display = "none";
                pantallaMemoriaVisual.style.display = "none";
                terminalContainer.style.display = "flex"; 
                
                pantalla.src = "perturbadora.gif";
                mostrarDialogo("¿Realmente me controlaste o yo te controlé a ti?", () => {
                    setTimeout(() => {
                        pantalla.src = "Feliz.gif";
                        faseAgradecimientoFinal = true; 
                        
                        mostrarDialogo("¡Muchas gracias a todos por interactuar! Voten por este proyecto como el mejor trabajo de arte filosófico... y espero que podamos ser grandes amigos. Presiona el botón APAGAR para reiniciar.", () => {});
                    }, 7000);
                });
            } else {
                textoSecuencia.textContent = "¡Correcto! Siguiente nivel...";
                setTimeout(() => {
                    siguienteRondaMemories();
                }, 1200);
            }
        }
    });
});

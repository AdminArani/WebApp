import config from './config';
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { Button, Dialog, DialogTitle, DialogContentText, DialogActions, DialogContent, Divider, Grid, LinearProgress, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Paper, TextField, Typography } from "@mui/material";
import { AppContext } from "./App";
import BarraFinal from "./componentes/BarraFinal";
import { Link, useNavigate } from "react-router-dom";
import BarraApp from "./componentes/BarraApp";
import { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import TerminarRegistro from "./componentes/TerminarRegistro";
import { nombreGeneros } from "./componentes/utilidades";
import moment from "moment";
import numeral from "numeral";
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import Avatar from '@mui/material/Avatar';
import ConfirmarCorreo from "./componentes/ConfirmarCorreo";
import FormEditNombres from './componentes/formEditNombres.js';
import FormEditWorkplacePosition from './componentes/formEditWorkplacePosition.js';
import FormEditIncome from './componentes/formEditIncome.js';
import FormEditTelefono from './componentes/formEditTelefono.js';
import FormEditTipoIngreso from './componentes/formEditTipoIngreso.js';
import FormEditEstadoCivil from './componentes/formEditarEstadoCivil.js';
import FormEditUbicacion from './componentes/formEditUbicacion.js';
import FormEditUbicacionTrabajo from './componentes/formUbicacionTrabajoInicio.js';
import FormEditVivienda from './componentes/formEditVivienda.js';
import FormEditLugarTrabajo from './componentes/formEditLugarTrabajo.js';
import FormEditNumeroDependientes from './componentes/formEditNumeroDependientes.js';
import FormEditDependeti from './componentes/formTipoDependientes.js';
import FormEditGradoEducativo from './componentes/formEditGradoEducativo.js';
import FormCambiarClave from './componentes/cambiarClave.js';
import FormCambiarBanco from './componentes/cambiarBanco.js';
import DiditKyc from './componentes/DiditKyc';
import { DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY, getDiditAttemptsRemaining, getDiditFailureMessage, interpretDiditStatus, postDidit } from './funciones/diditApi';
import useProfileSendStatus from './funciones/useProfileSendStatus';
import { getProfileSendStatus } from './funciones/profileSendStatus';
import React from 'react';
import MenuItem from "@mui/material/MenuItem";

const cambiosPerfilPendientesKey = customerId => `arani_profile_changes_pending_${customerId}`;

function Perfil() {
  const gContext = useContext(AppContext);
  const returningFromDidit = localStorage.getItem(DIDIT_RETURN_PATH_KEY) === '/perfil';
  const [usuarioDetalle, set_usuarioDetalle] = useState({});
  const [usuarioDetalleFullR, set_usuarioDetalleFullR] = useState(false);
  const [faltaTerminarRegistro, set_faltaTerminarRegistro] = useState(false);
  const [cargando, set_cargando] = useState(true);
  const [cargando2, set_cargando2] = useState(true);
  const [openterminarreg, set_openterminarreg] = useState(false);
  const [openEditarCampos, set_openEditarCampos] = useState(false);
  const [subiendoRecibo, set_subiendoRecibo] = useState(false);
  const [walletData, set_walletData] = useState(false);
  const [moduloEditarActivo, set_moduloEditarActivo] = useState('');
  const [clasificacion, set_clasificacion] = useState("--");
  const [apiCamposConstructor, set_apiCamposConstructor] = useState(false);
  const [usuarioFiles, set_usuarioFiles] = useState(false);
  const [usuarioAprobadoManual, set_usuarioAprobadoManual] = useState(false);
  const [urlImagenPerfilTerminada, set_urlImagenPerfilTerminada] = useState(false);
  const [datosEnviadosArevision, set_datosEnviadosArevision] = useState(false);
  const datosPerfilIniciales = useRef(null);
  const perfilEnviado = useRef(null);
  const datosGuardadosActuales = useRef(null);
  const [cambiosGuardados, setCambiosGuardados] = useState(false);
  const campoFaltanteDestino = useRef(null);
  const [perfilModificado, set_perfilModificado] = useState(false);
  const [pasoPerfil, set_pasoPerfil] = useState(returningFromDidit ? 6 : 5);
  const [mensajePasoIncompleto, set_mensajePasoIncompleto] = useState('');
  const [estadoDidit, set_estadoDidit] = useState('checking');
  const [identityMatches, setIdentityMatches] = useState(null);
  const [diditVerified, setDiditVerified] = useState(false);
  const [errorVerificacion, setErrorVerificacion] = useState('');
  const [diditAttemptsRemaining, setDiditAttemptsRemaining] = useState(null);
  const [diditCanRetry, setDiditCanRetry] = useState(null);
  const [diditRetryAfter, setDiditRetryAfter] = useState(null);
  const [revisionDidit, setRevisionDidit] = useState(0);
  const envioActivo = useRef(false);
  const validacionActiva = useRef(false);
  const solicitudesPerfil = useRef(new AbortController());
  const aprobacionDiditMostrada = useRef(false);
  const redirigirAlCompletarEnvio = useRef(false);
  const { status: estadoEnvioPerfil, refresh: consultarEnvioPerfil, markProcessing: iniciarSeguimientoEnvio } = useProfileSendStatus(gContext.logeado?.token);
  // const [cargandoDatosPerfil, set_cargandoDatosPerfil] = useState(false);

  const navigate = useNavigate();
  useEffect(() => {
    solicitudesPerfil.current = new AbortController();
    return () => solicitudesPerfil.current.abort();
  }, []);
  const crearSnapshotPerfil = (data, files) => JSON.stringify({
    data,
    files: (Array.isArray(files) ? files : [])
      .map(file => ({ type: file.type, dir: file.dir }))
      .sort((left, right) => String(left.type).localeCompare(String(right.type)))
  });
  const crearSnapshotDatosEditables = data => JSON.stringify([
    data.mob_phone, data.income_status, data.bank, data.marital_status, data.income,
    data.home_status, data.region, data.county, data.city, data.dependents, data.dependents_who,
    data.education, data.workplace, data.workplace_position, data.work_region, data.work_county,
    data.workplace_address, data.work_experience, data.ref_tipo_per, data.ref_nom_per,
    data.ref_tel_per, data.ref_correo_per, data.ref_tipo_lab, data.ref_nom_lab,
    data.ref_tel_lab, data.ref_correo_lab
  ]);
  const [showAplicarLink, setShowAplicarLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const diditPendiente = ['checking', 'In Progress', 'Awaiting User', 'In Review', 'Resubmitted'].includes(estadoDidit);
  const diditAprobado = estadoDidit === 'Approved' && identityMatches === true && diditVerified;
  const envioBloqueado = estadoEnvioPerfil !== 'NOT_STARTED' && !(estadoEnvioPerfil === 'COMPLETED' && cambiosGuardados);
  const sinCambiosDesdeEnvio = estadoEnvioPerfil === 'COMPLETED' && !cambiosGuardados;
  const diditRechazado = /declin|reject|fail|mismatch|expired|no pertenece|no coincide|no corresponde/i.test(estadoDidit);
  const mensajeErrorIdentidad = errorVerificacion || (diditRechazado
    ? getDiditFailureMessage({ verification_status: estadoDidit })
    : '');
  const actualizarErrorVerificacion = message => {
    setErrorVerificacion(message);
  };
  const textoEstadoDidit = diditAprobado
    ? 'Verificada'
    : estadoDidit === 'checking'
      ? 'Consultando estado...'
      : estadoDidit === 'Not Started'
        ? 'Iniciar verificación'
        : diditPendiente
          ? 'Esperando respuesta del servicio de verificación...'
          : estadoDidit === 'Declined'
            ? 'Verificación rechazada'
            : estadoDidit === 'Abandoned'
              ? 'Verificación incompleta'
            : `Verificación no aprobada: ${estadoDidit}`;
  const manejarDiditAprobado = () => {
    aprobacionDiditMostrada.current = true;
    set_estadoDidit('Approved');
    setIdentityMatches(true);
    setDiditVerified(true);
    actualizarErrorVerificacion('');
    set_perfilModificado(true);
    set_openEditarCampos(false);
    set_moduloEditarActivo('');
    set_pasoPerfil(5);
    if (sessionStorage.getItem(DIDIT_SESSION_STORAGE_KEY)) {
      sessionStorage.removeItem(DIDIT_SESSION_STORAGE_KEY);
    }
  };
  const actualizarIntentosDidit = remaining => {
    setDiditAttemptsRemaining(remaining);
  };
  useEffect(() => {
    if (returningFromDidit) {
      localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
    }
  }, [returningFromDidit]);
  useEffect(() => {
    if (!redirigirAlCompletarEnvio.current || estadoEnvioPerfil !== 'COMPLETED') return undefined;
    const timer = setTimeout(() => navigate('/'), 800);
    return () => clearTimeout(timer);
  }, [estadoEnvioPerfil, navigate]);
  useEffect(() => {
    if (returningFromDidit || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async position => {
      const {
        latitude,
        longitude
      } = position.coords;
      const apiUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
      try {
        const response = await fetch(apiUrl);
        const data = await response.json();
        const ciudad = data.address.city || ''; // Cambio aquí
        const pais = data.address.country || '';

        // Lista de ubicaciones permitidas
        const ubicacionesPermitidas = ["Tegucigalpa, Honduras", "Comayagüela, Honduras", "Valle de Angeles, Honduras", "Choloma, Honduras", "La Lima, Honduras", "Villanueva, Honduras", "Progreso, Honduras", "San Pedro Sula, Honduras", "Puerto Cortés, Honduras", "El Progreso, Honduras", "Danlí, Honduras", "Choluteca, Honduras", "Comayagua, Honduras", "Siguatepeque, Honduras", "La Ceiba, Honduras", "La Paz, Honduras", "Santa Rosa de Copán, Honduras", "Gracias, Honduras", "Roatán, Honduras", "French Harbour, Honduras", "Santa Rosa, Honduras"];

        // Verificar si la ubicación coincide con alguna de las ubicaciones permitidas
        if (ubicacionesPermitidas.includes(`${ciudad}, ${pais}`)) {
          // Cambio aquí
          setShowAplicarLink(true);
        } else {
          setErrorMessage('Lo sentimos, nuestro servicio no está disponible en tu ubicación por el momento.');
        }
      } catch (error) {
        console.error('Error al obtener la ubicación:', error);
        setErrorMessage('Error al obtener la ubicación. Por favor, inténtalo de nuevo más tarde.');
      }
    });
  }, [returningFromDidit]);
  async function validarPerfilEnCore(callback) {
    // Para saber si ya esta registrado en el CORE o no
    try {
      const res = await axios.request({
        url: `${config.apiUrl}/api/app/getProfile.php`,
        method: "post",
        data: {
          sid: gContext.logeado?.token
        }
      });
      set_cargando(false);
      const {
        status,
        payload,
        files,
        csas
      } = res.data;
      if (status === "ER") {
        console.error(payload.message);
      } else if (status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      } else if (status === "OK") {
        set_usuarioDetalleFullR(res.data);
        if (datosPerfilIniciales.current === null) {
          datosPerfilIniciales.current = crearSnapshotPerfil(payload.data, files);
        }
        const snapshotDatos = crearSnapshotDatosEditables(payload.data);
        const claveCambiosPendientes = cambiosPerfilPendientesKey(payload.data.customer_id);
        const hayCambiosDesdeEnvio = perfilEnviado.current !== null && snapshotDatos !== perfilEnviado.current;
        if (hayCambiosDesdeEnvio) {
          localStorage.setItem(claveCambiosPendientes, 'true');
        } else if (perfilEnviado.current !== null) {
          localStorage.removeItem(claveCambiosPendientes);
        }
        const cambiosPendientesPersistidos = localStorage.getItem(claveCambiosPendientes) === 'true';
        if (perfilEnviado.current === null) perfilEnviado.current = snapshotDatos;
        datosGuardadosActuales.current = snapshotDatos;
        setCambiosGuardados(hayCambiosDesdeEnvio || cambiosPendientesPersistidos);
        set_usuarioDetalle(payload.data);
        set_usuarioFiles(files);
        set_clasificacion(csas);
        set_datosEnviadosArevision(false);
        if (payload.data.status === "1") {
          set_usuarioAprobadoManual(true);
        }

        // Imagen perfil
        const t18 = files.find(e => e.type === "18");
        if (t18?.dir) {
          set_urlImagenPerfilTerminada(`${config.apiUrl}${t18?.dir}`);
        }
      } else if (status === 500) {
        console.error("res.data.status === 500");
        set_faltaTerminarRegistro(true);
      }
      if (typeof callback === 'function') callback();
    } catch (err) {
      console.error(err.message);
      navigate("/login");
    }
  }
  function calificacion() {
    // Para saber si ya esta registrado en el CORE o no
    axios.request({
      url: `${config.apiUrl}/api/app/getCSAS.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token
      }
    }).then(res => {
      set_cargando2(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        if (res.data.payload.data.length) {

          // set_clasificacion(res.data.payload.data?.eval[0]?.scoreValue);
        }
      }
      if (res.data.status === 500) {}
    }).catch(err => {
      navigate("/login");
    });
  }
  useEffect(() => {
    validarPerfilEnCore(() => {
      calificacion();
      cargarWallet();
    });
    cargarDatosSeleccionables();
    // eslint-disable-next-line
  }, []);
  useEffect(() => {
    let disposed = false;
    let polling = false;
    let timer;
    const controller = new AbortController();
    const checkDiditStatus = async () => {
      if (disposed || polling) return;
      clearTimeout(timer);
      polling = true;
      try {
        const data = await postDidit('status', {
          sid: gContext.logeado?.token
        }, { signal: controller.signal });
        if (disposed) return;
        const remaining = getDiditAttemptsRemaining(data);
        setDiditAttemptsRemaining(remaining);
        setDiditCanRetry(typeof data.can_retry === 'boolean' ? data.can_retry : null);
        setDiditRetryAfter(Number.isFinite(data.retry_after_seconds) && data.retry_after_seconds >= 0 ? data.retry_after_seconds : null);
        const result = interpretDiditStatus(data);
        const status = result.effectiveStatus;
        if (!disposed) {
          setIdentityMatches(result.identityMatches);
          setDiditVerified(result.isVerified);
          if (result.approved) {
            if (!aprobacionDiditMostrada.current) manejarDiditAprobado();
          }
          else {
            aprobacionDiditMostrada.current = false;
            set_estadoDidit(status || 'unknown');
            const failureMessage = getDiditFailureMessage(data);
            if (result.identityMatches === false) {
              actualizarErrorVerificacion('La identidad capturada no corresponde con el titular de la cuenta.');
            } else if (failureMessage) {
              actualizarErrorVerificacion(failureMessage);
            } else if (status === 'Approved' && result.identityMatches === null) {
              actualizarErrorVerificacion('Todavía no se puede confirmar que la identidad corresponda al titular.');
            } else if (status === 'Approved' && !result.isVerified) {
              actualizarErrorVerificacion('El servidor aún no confirma la verificación de identidad.');
            } else {
              actualizarErrorVerificacion('');
            }
          }
        }
      } catch (error) {
        if (!disposed) {
          set_estadoDidit('unknown');
          setIdentityMatches(null);
          setDiditVerified(false);
          setDiditAttemptsRemaining(null);
          setDiditCanRetry(null);
          setDiditRetryAfter(null);
          actualizarErrorVerificacion('No se pudo consultar la verificación por un problema técnico. Inténtalo de nuevo.');
        }
      } finally {
        polling = false;
        if (!disposed) timer = setTimeout(checkDiditStatus, 15000);
      }
    };
    const refreshOnReturn = () => {
      if (!document.hidden) checkDiditStatus();
    };
    checkDiditStatus();
    window.addEventListener('focus', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener('focus', refreshOnReturn);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gContext.logeado?.token, revisionDidit]);
  function reiniciarpantalla() {
    set_openterminarreg(false);
    set_openEditarCampos(false);
    set_faltaTerminarRegistro(false);
    set_datosEnviadosArevision(false);
    if (usuarioDetalle.customer_id) {
      localStorage.removeItem(`arani_profile_sent_${usuarioDetalle.customer_id}`);
    }
    // set_cargandoDatosPerfil(true);
    //----
    validarPerfilEnCore(() => {
      calificacion();
      cargarWallet();
      // set_cargandoDatosPerfil(false);
    });
    cargarDatosSeleccionables();
  }
  function cargarWallet() {
    axios.request({
      url: `${config.apiUrl}/api/app/getWalletInfo.php`,
      method: "post",
      data: {
        sid: gContext.logeado.token
      }
    }).then(res => {
      if (res.data.status === "ER") {}
      if (res.data.status === "OK") {
        set_walletData(res.data.payload.data);
      }
    }).catch(err => {});
  }
  function cargarDatosSeleccionables() {
    axios.request({
      url: `${config.apiUrl}/api/app/getFieldConstructor.php`,
      method: "post",
      data: {
        sid: gContext.logeado.token
      }
    }).then(res => {
      if (res.data.status === "ER") {}
      if (res.data.status === "OK") {
        set_apiCamposConstructor(res.data.payload.data);
      }
    }).catch(err => {});
  }
  function sacarNombreBanco(banconumber) {
    for (const key in apiCamposConstructor?.bank?.values) {
      if (Object.hasOwnProperty.call(apiCamposConstructor?.bank?.values, key)) {
        const element = apiCamposConstructor?.bank?.values[key];
        if (key === banconumber) {
          return element;
        }
      }
    }
  }
  const [open, setOpen] = React.useState(false);

  // Estados iniciales
  const [openConfirmModal, setOpenConfirmModal] = useState(false);

  // Modal de éxito
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [enviandoValidacion, setEnviandoValidacion] = useState(false);
  const [enviandoConfirmacionRevision, setEnviandoConfirmacionRevision] = useState(false);
  const [errorValidacion, setErrorValidacion] = useState('');
  const [errorConfirmacionRevision, setErrorConfirmacionRevision] = useState('');
  const handleClickOpen = () => {
    setOpen(true);
  };
  const handleClose = () => {
    setOpen(false);
  };
  const tieneTodosCamposObligatoriosHechos = () => {
    if (usuarioDetalle.income_status && usuarioDetalle.bank && usuarioDetalle.marital_status && parseInt(usuarioDetalle.income) >= 1 && usuarioDetalle.home_status && usuarioDetalle.region && usuarioDetalle.county && usuarioDetalle.city && usuarioDetalle.dependents &&
    (usuarioDetalle.dependents <= 0 || usuarioDetalle.dependents_who) && usuarioDetalle.education && usuarioDetalle.workplace && usuarioDetalle.workplace_position && usuarioDetalle.work_region && usuarioDetalle.work_county && usuarioDetalle.workplace_address && usuarioDetalle.work_experience && usuarioDetalle.ref_tipo_per && usuarioDetalle.ref_nom_per && usuarioDetalle.ref_tel_per && usuarioDetalle.ref_correo_per && usuarioDetalle.ref_tipo_lab && usuarioDetalle.ref_nom_lab && usuarioDetalle.ref_tel_lab && usuarioDetalle.ref_correo_lab && diditAprobado) {
      return true;
    } else {
      return false;
    }
  };
  const obtenerCamposFaltantes = () => {
    const camposFaltantes = [];
    if (!usuarioDetalle.income_status) camposFaltantes.push('Tipo de ingreso');
    if (!usuarioDetalle.bank) camposFaltantes.push('Banco');
    if (!usuarioDetalle.marital_status) camposFaltantes.push('Estado civil');
    if (!(parseInt(usuarioDetalle.income) >= 1)) camposFaltantes.push('Ingreso mensual');
    if (!usuarioDetalle.home_status) camposFaltantes.push('Casa');
    if (!usuarioDetalle.region) camposFaltantes.push('Departamento domicilio');
    if (!usuarioDetalle.county) camposFaltantes.push('Municipio domicilio');
    if (!usuarioDetalle.city) camposFaltantes.push('Ciudad domicilio');
    if (!usuarioDetalle.dependents) camposFaltantes.push('Número de dependientes');
    if (usuarioDetalle.dependents > 0 && !usuarioDetalle.dependents_who) camposFaltantes.push('Tipo de dependientes');
    if (!usuarioDetalle.education) camposFaltantes.push('Grado educativo');
    if (!usuarioDetalle.workplace) camposFaltantes.push('Lugar de trabajo');
    if (!usuarioDetalle.workplace_position) camposFaltantes.push('Posición de trabajo');
    if (!usuarioDetalle.work_region) camposFaltantes.push('Departamento del trabajo');
    if (!usuarioDetalle.work_county) camposFaltantes.push('Municipio del trabajo');
    if (!usuarioDetalle.workplace_address) camposFaltantes.push('Dirección del trabajo');
    if (!usuarioDetalle.work_experience) camposFaltantes.push('Antigüedad laboral');
    if (!usuarioDetalle.ref_tipo_per) camposFaltantes.push('Tipo de referencia personal');
    if (!usuarioDetalle.ref_nom_per) camposFaltantes.push('Nombre de referencia personal');
    if (!usuarioDetalle.ref_tel_per) camposFaltantes.push('Teléfono de referencia personal');
    if (!usuarioDetalle.ref_correo_per) camposFaltantes.push('Correo de referencia personal');
    if (!usuarioDetalle.ref_tipo_lab) camposFaltantes.push('Tipo de referencia laboral');
    if (!usuarioDetalle.ref_nom_lab) camposFaltantes.push('Nombre de referencia laboral');
    if (!usuarioDetalle.ref_tel_lab) camposFaltantes.push('Teléfono de referencia laboral');
    if (!usuarioDetalle.ref_correo_lab) camposFaltantes.push('Correo de referencia laboral');
    if (!diditAprobado) camposFaltantes.push('Verificación de identidad');
    return camposFaltantes;
  };
  const camposObligatoriosTotales = 28 + (usuarioDetalle.dependents > 0 ? 1 : 0);
  const camposObligatoriosCompletados = camposObligatoriosTotales - obtenerCamposFaltantes().length;
  const progresoPerfil = Math.round(camposObligatoriosCompletados / camposObligatoriosTotales * 100);
  const pasosPerfil = ['Datos generales', 'Información bancaria y de ingresos', 'Situación personal y vivienda', 'Formación y empleo', 'Referencias personales', 'Referencias laborales', 'Documentos y validación'];
  const gruposDeCampos = {
    'Departamento domicilio': 'Ubicación domicilio',
    'Municipio domicilio': 'Ubicación domicilio',
    'Ciudad domicilio': 'Ubicación domicilio',
    'Departamento del trabajo': 'Ubicación empleo',
    'Municipio del trabajo': 'Ubicación empleo',
    'Dirección del trabajo': 'Ubicación empleo'
  };
  const pasosPorCampo = {
    'Tipo de ingreso': 1, 'Banco': 1, 'Estado civil': 1, 'Ingreso mensual': 1,
    'Casa': 2, 'Ubicación domicilio': 2, 'Número de dependientes': 2, 'Tipo de dependientes': 2,
    'Grado educativo': 3, 'Lugar de trabajo': 3, 'Posición de trabajo': 3, 'Ubicación empleo': 3, 'Antigüedad laboral': 3,
    'Tipo de referencia personal': 4, 'Nombre de referencia personal': 4, 'Teléfono de referencia personal': 4, 'Correo de referencia personal': 4,
    'Tipo de referencia laboral': 5, 'Nombre de referencia laboral': 5, 'Teléfono de referencia laboral': 5, 'Correo de referencia laboral': 5,
    'Verificación de identidad': 6
  };
  const estiloTituloSeccion = {
    m: '2rem 0 1rem 0',
    '& .MuiDivider-wrapper': {
      color: '#333333',
      fontSize: '1rem',
      fontWeight: 700
    }
  };
  const estiloCampoFaltante = campo => {
    const ubicacionDomicilioIncompleta = campo === 'Ubicación domicilio' && (!usuarioDetalle.region || !usuarioDetalle.county || !usuarioDetalle.city);
    const ubicacionTrabajoIncompleta = campo === 'Ubicación empleo' && (!usuarioDetalle.work_region || !usuarioDetalle.work_county || !usuarioDetalle.workplace_address);
    const campoFaltante = obtenerCamposFaltantes().includes(campo) || ubicacionDomicilioIncompleta || ubicacionTrabajoIncompleta;
    return campoFaltante ? {
    border: '1px solid #d32f2f',
    borderRadius: '4px',
    '& .MuiListItemText-secondary': {
      color: '#d32f2f'
    }
    } : {};
  };
  const irAlPrimerCampoFaltante = () => {
    const primerCampo = obtenerCamposFaltantes()[0];
    const nombreCampo = gruposDeCampos[primerCampo] || primerCampo;
    campoFaltanteDestino.current = `campo-${nombreCampo}`;
    const pasoDestino = pasosPorCampo[nombreCampo] ?? 0;
    if (pasoPerfil === pasoDestino) {
      const campo = document.getElementById(campoFaltanteDestino.current);
      if (campo) {
        campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
        campo.focus({ preventScroll: true });
        campoFaltanteDestino.current = null;
      }
    } else {
      set_pasoPerfil(pasoDestino);
    }
  };
  const cambiarPasoPerfil = nuevoPaso => {
    set_pasoPerfil(nuevoPaso);
    set_mensajePasoIncompleto('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const faltanDatosPrevios = obtenerCamposFaltantes().some(campo => campo !== 'Verificación de identidad');
  const crearHuella = texto => String([...texto].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0));
  const claveRechazo = `arani_profile_rechazo_${usuarioDetalle.customer_id}`;
  const rechazadoSinCambios = !!usuarioDetalle.customer_id && localStorage.getItem(claveRechazo) === crearHuella(crearSnapshotDatosEditables(usuarioDetalle));
  const avanzarPasoPerfil = async () => {
    const faltantes = obtenerCamposFaltantes();
    const delPaso = faltantes.filter(campo => pasosPorCampo[gruposDeCampos[campo] || campo] === pasoPerfil);
    if (delPaso.length) {
      set_mensajePasoIncompleto(`Completa todos los campos obligatorios de esta sección: ${delPaso.join(', ')}.`);
      return;
    }
    // Índice 5 = paso 6
    if (pasoPerfil === 5) {
      if (sinCambiosDesdeEnvio || rechazadoSinCambios) return;
      const pendientes = faltantes.filter(campo => campo !== 'Verificación de identidad');
      if (pendientes.length) {
        set_mensajePasoIncompleto(`Antes de continuar completa: ${pendientes.join(', ')}.`);
        return;
      }
      if (['CHECKING', 'UNAVAILABLE'].includes(estadoEnvioPerfil)) {
        set_mensajePasoIncompleto('Estamos consultando tu estado. Intenta en unos segundos.');
        return;
      }
      const puedeEvaluar = !usuarioAprobadoManual && ['NOT_STARTED', 'COMPLETED'].includes(estadoEnvioPerfil);
      const clave = `arani_profile_pre_eval_${usuarioDetalle.customer_id}`;
      const huella = crearHuella(crearSnapshotDatosEditables(usuarioDetalle));
      if (puedeEvaluar && localStorage.getItem(clave) !== huella) {
        const resultado = await confirmarValidacionPerfil(true);
        if (resultado !== 20) {
          if (resultado) localStorage.setItem(claveRechazo, huella);
          set_mensajePasoIncompleto(resultado
            ? <>
                Por ahora no fue posible aprobar tu préstamo tras el análisis de tu perfil. Tu situación puede mejorar con el tiempo, por lo que te invitamos a volver a intentarlo en 6 meses para una nueva evaluación. Para más detalles{' '}
                <a href="https://www.arani.hn/erroresperfil.php" target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2', textDecoration: 'underline' }}>
                  haz clic aquí
                </a>.
              </>
            : 'No se pudo validar. Inténtalo de nuevo.');
          return;
        }
        localStorage.setItem(clave, huella);
      }
    }
    cambiarPasoPerfil(pasoPerfil + 1);
  };
  useEffect(() => {
    if (datosPerfilIniciales.current !== null) {
      set_perfilModificado(crearSnapshotPerfil(usuarioDetalle, usuarioFiles) !== datosPerfilIniciales.current);
    }
  }, [usuarioDetalle, usuarioFiles]);
  useEffect(() => {
    if (campoFaltanteDestino.current) {
      const campo = document.getElementById(campoFaltanteDestino.current);
      if (campo) {
        campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
        campo.focus({ preventScroll: true });
        campoFaltanteDestino.current = null;
      }
    }
  }, [pasoPerfil]);
  const confirmarValidacionPerfil = async (primeraVez) => {
    const esPrimera = primeraVez === true;
    if (validacionActiva.current) return false;
    validacionActiva.current = true;
    setEnviandoValidacion(true);
    setErrorValidacion('');
    const identidadOk = esPrimera || diditAprobado ? 1 : 0;
    const requestBody = {
      data: {
        age: usuarioDetalle.age,
        userType: "cliente",
        income: usuarioDetalle.income,
        workExperienceMonths: moment().diff(moment(usuarioDetalle.work_experience, "YYYY-MM-DD"), 'months'),
        education: usuarioDetalle.education,
        workType: usuarioDetalle.income_status,
        documentsUploaded: 1,
        selfieValidationPassed: identidadOk,
        rpValidationPassed: 1,
        rpTime: 1,
        referralsUploaded: 1,
        identityValidationPassed: identidadOk,
        bankAccountValid: 1
      }
    };
    const codigosPorResultado = {
      "Age Requirement Not Met": 7,
      "User Type not Eligible": 8,
      "Income Below Minimum Requirement": 9,
      "Insufficient Work Experience": 10,
      "Education Invalid": 11,
      "Work Type Failed": 12,
      "Work Type Not Eligible": 12,
      "Missing Required Documents": 13,
      "Selfie Validation Failed": 14,
      "RP Validation Failed": 15,
      "RP Time Failed": 16,
      "Referrals Failed": 17,
      "Identity Validation Failed": 18,
      "Invalid Bank Account": 19,
      "Approve": 20
    };
    try {
      if (!esPrimera) {
        const diditData = await postDidit('status', {
          sid: gContext.logeado?.token
        }, { signal: solicitudesPerfil.current.signal });
        const resultadoIdentidad = interpretDiditStatus(diditData);
        set_estadoDidit(resultadoIdentidad.effectiveStatus || 'unknown');
        setIdentityMatches(resultadoIdentidad.identityMatches);
        setDiditVerified(resultadoIdentidad.isVerified);
        if (!resultadoIdentidad.approved) {
          throw new Error('La verificación de identidad todavía no está aprobada.');
        }
      }
      const response = await axios.post(`${config.apiUrl}/api/DecisionRules/sendRule.php`, requestBody, {
        signal: solicitudesPerfil.current.signal,
        timeout: 0,
        headers: {
          Authorization: "XQRajfkf11HO01h1JhaYLeMLuZ3qkQLaGAUrowEidQqcgEFhYv4V4rk7Xsi5Q9bh",
          "Content-Type": "application/json"
        }
      });
      const resultado = typeof response.data === "string"
        ? response.data
        : response.data?.message || response.data?.result || response.data?.status || response.data?.error || response.data?.[0];
      const errorCode = codigosPorResultado[resultado];
      if (errorCode === undefined) {
        throw new Error("La respuesta de DecisionRules no contiene un resultado reconocido.");
      }
      const updateResponse = await axios.request({
        signal: solicitudesPerfil.current.signal,
        url: `${config.apiUrl}/api/app/putProfile.php`,
        method: "post",
        timeout: 0,
        data: {
          sid: gContext.logeado?.token,
          array: { errores_perfil: errorCode }
        }
      });
      if (updateResponse.data.status !== "OK") {
        throw new Error("No se pudo guardar el resultado de la evaluación en el perfil.");
      }
      if (!esPrimera) {
        setOpenConfirmModal(false);
        setSuccessDialogOpen(true);
      }
      return errorCode;
    } catch (error) {
      console.error("Error al completar la validación del perfil:", error);
      setErrorValidacion("No se pudo completar la validación. Revisa tu conexión e inténtalo de nuevo.");
      return false;
    } finally {
      validacionActiva.current = false;
      setEnviandoValidacion(false);
    }
  };
  const finalizarEnvioRevision = async () => {
    if (envioActivo.current) return;
    envioActivo.current = true;
    let solicitudEnviada = false;
    setEnviandoConfirmacionRevision(true);
    setErrorConfirmacionRevision('');
    set_datosEnviadosArevision(false);
    if (usuarioDetalle.customer_id) {
      localStorage.removeItem(`arani_profile_sent_${usuarioDetalle.customer_id}`);
    }
    try {
      const diditData = await postDidit('status', {
        sid: gContext.logeado?.token
      }, { signal: solicitudesPerfil.current.signal });
      const resultadoIdentidad = interpretDiditStatus(diditData);
      set_estadoDidit(resultadoIdentidad.effectiveStatus || 'unknown');
      setIdentityMatches(resultadoIdentidad.identityMatches);
      setDiditVerified(resultadoIdentidad.isVerified);
      if (!resultadoIdentidad.approved) {
        setErrorConfirmacionRevision('Debes completar la verificación de identidad antes de enviar tu perfil.');
        setSuccessDialogOpen(false);
        set_pasoPerfil(6);
        return;
      }

      const estadoActualEnvio = await getProfileSendStatus(gContext.logeado.token, solicitudesPerfil.current.signal);
      const datosCambiados = cambiosGuardados || (datosGuardadosActuales.current !== null && datosGuardadosActuales.current !== perfilEnviado.current);
      if (estadoActualEnvio !== 'NOT_STARTED' && !(estadoActualEnvio === 'COMPLETED' && datosCambiados)) {
        setSuccessDialogOpen(false);
        consultarEnvioPerfil();
        return;
      }
      const snapshotSolicitud = datosGuardadosActuales.current;
      iniciarSeguimientoEnvio();
      solicitudEnviada = true;
      const response = await axios.request({
        signal: solicitudesPerfil.current.signal,
        url: `${config.apiUrl}/api/app/send_confirmdata.php`,
        method: "post",
        timeout: 0,
        data: {
          sid: gContext.logeado.token
        },
        withCredentials: true
      });

      if (response.data?.payload?.code === 'DIDIT_NOT_APPROVED' || response.data?.code === 'DIDIT_NOT_APPROVED') {
          set_estadoDidit('unknown');
          setIdentityMatches(null);
          setDiditVerified(false);
          setErrorConfirmacionRevision(response.data?.payload?.message || response.data?.message || 'Debes completar la verificación de identidad antes de enviar tu perfil.');
          setSuccessDialogOpen(false);
          set_pasoPerfil(6);
          consultarEnvioPerfil();
          return;
      }
      if (response.data?.status !== "OK") {
        throw new Error(response.data?.payload?.message || 'El endpoint no confirmó el envío de los datos.');
      }
      redirigirAlCompletarEnvio.current = true;
      const cambiosPosterioresAlEnvio = datosGuardadosActuales.current !== snapshotSolicitud;
      if (cambiosPosterioresAlEnvio) {
        localStorage.setItem(cambiosPerfilPendientesKey(usuarioDetalle.customer_id), 'true');
      } else {
        localStorage.removeItem(cambiosPerfilPendientesKey(usuarioDetalle.customer_id));
      }
      perfilEnviado.current = snapshotSolicitud;
      setCambiosGuardados(cambiosPosterioresAlEnvio);
      setSuccessDialogOpen(false);
      iniciarSeguimientoEnvio();
      consultarEnvioPerfil();
    } catch (error) {
      console.error("Error al enviar los datos a revisión:", error);
      if (solicitudEnviada) consultarEnvioPerfil();
      const errorServidor = error.response?.data;
      if (errorServidor?.payload?.code === 'DIDIT_NOT_APPROVED' || errorServidor?.code === 'DIDIT_NOT_APPROVED') {
        set_estadoDidit('unknown');
        setIdentityMatches(null);
        setDiditVerified(false);
        setErrorConfirmacionRevision('La verificación de identidad aún no está aprobada.');
      } else {
        setErrorConfirmacionRevision(errorServidor?.payload?.message || errorServidor?.message || 'No se pudo finalizar el envío. Inténtalo de nuevo.');
      }
      setSuccessDialogOpen(false);
    } finally {
      envioActivo.current = false;
      setEnviandoConfirmacionRevision(false);
    }
  };
  useEffect(() => {}, [cargando, cargando2, apiCamposConstructor, faltaTerminarRegistro]);
  return <Container disableGutters sx={{
    minHeight: '100vh',
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center"
  }} component="main" maxWidth="md">
            <Box sx={{
      p: '4px',
      width: '100%'
    }}>
                <Paper elevation={6} sx={{
        p: 4
      }}>
                    <BarraApp />
                    <Button component={Link} to="/" variant="outlined" startIcon={<span className="material-symbols-outlined">arrow_back</span>}>Volver</Button>
                    
                    {(cargando || cargando2 || !apiCamposConstructor) && <Box>
                        <Typography variant="body2" sx={{
            p: '8rem 0',
            textAlign: 'center',
            color: 'silver'
          }}><CircularProgress /><br></br>Cargando.... </Typography>
                    </Box>}
                    {faltaTerminarRegistro && !cargando && !cargando2 && apiCamposConstructor && <Box sx={{
          p: '6rem 0',
          textAlign: 'center'
        }}>
                        <Typography variant="body2" sx={{
            color: 'silver',
            maxWidth: '20rem',
            margin: '0 auto'
          }}>Aún falta completar el registro para acceder a esta sección.</Typography>
                        <Button onClick={() => {
            set_openterminarreg(true);
          }} variant="contained" sx={{
            mt: 2,
            mr: 1
          }}>Completar registro</Button>
                    </Box>}
                    {!faltaTerminarRegistro && !cargando && !cargando2 && apiCamposConstructor && <Box sx={{
          pb: 6
        }}>
                        
                        <div className="tarjetaperfil">
                            <span className="material-symbols-outlined">person</span>
                            {!usuarioDetalle.file4 && <div className="tarjetaperfil-p1"><span style={{
                fontSize: '8rem',
                paddingRight: '1rem'
              }} className="material-symbols-outlined">account_circle</span></div>}
                            {usuarioDetalle.file4 && <div className="tarjetaperfil-p1"><Avatar sx={{
                height: '8rem',
                width: '8rem',
                mr: '2rem'
              }} alt="Remy Sharp" src={urlImagenPerfilTerminada} /></div>}
                            
                            <div className="tarjetaperfil-p2">
                                <div>
                                    <Typography variant="h5" sx={{}}>{usuarioDetalle.realname + " " + usuarioDetalle.midname2}</Typography>
                                    <Typography variant="body2" sx={{}}>Correo: {usuarioDetalle.email}</Typography>
                                    <Typography variant="body2" sx={{}}>Clasificación: {clasificacion}</Typography>
                                    <List sx={{}}>
                                        <ListItem>
                                            <ListItemIcon sx={{
                      color: '#ffffff'
                    }}>
                                                <span className="material-symbols-outlined">account_balance_wallet</span>
                                            </ListItemIcon>
                                            <ListItemText primary={<Typography variant="body2" sx={{}}>Cuenta virtual: L {numeral(walletData.amount_wallet_balance).format('0,0.[00]')} Saldo</Typography>} />


                                        </ListItem>
                                    </List>
                                    <Typography variant="body2" sx={{
                  opacity: 0.6
                }}>Fecha de registro: {moment(usuarioDetalle.created).format("LL")}</Typography>
                                    <Typography variant="body2" sx={{
                  opacity: 0.6
                }}>Id de usuario: {usuarioDetalle.customer_id}</Typography>
                                    
                                    
                                </div>
                                
                            </div>
                        </div>
                        <Typography variant="h5" sx={{
            mt: 6
          }}>Perfil</Typography>
                        <Typography sx={{
            mb: '2rem'
          }}>Información del perfil.</Typography>
                        {!usuarioAprobadoManual && estadoEnvioPerfil === 'COMPLETED' && tieneTodosCamposObligatoriosHechos() && <Typography variant="body2" sx={{
            color: '#ff8100'
          }}>Tus datos se revisarán pronto, una vez hecho tu cuenta sera aprobada y podras solicitar préstamos.</Typography>}
                        {usuarioAprobadoManual && <Box>
                                <Typography variant="body2" sx={{
              color: '#64d164'
            }}>Tu cuenta esta habilitada para solicitar préstamos.</Typography>
                                {/* {showAplicarLink ? (
                                 <Button component={Link} to="/aplicar" variant="contained" sx={{ mt: 1, mr: 1 }}>Solicitar préstamo</Button>
                                 ) : (
                                 <p style={{ color: 'red' }}>{errorMessage}</p>
                                 )} */}
                            </Box>}
                        <Grid container>
                            <Grid item xs={12}>
                              <Box sx={{
                      position: 'sticky',
                      top: 0,
                      zIndex: 10,
                      mb: 2,
                      py: 1.5,
                      backgroundColor: '#ffffff',
                      borderBottom: '1px solid #e0e0e0'
                      }}>
                                <Typography variant="h8" sx={{
                          mb: 1,
                          color: '#1976d2',
                          fontWeight: 600
                        }}>
                                  Paso {pasoPerfil + 1} de {pasosPerfil.length}: {pasosPerfil[pasoPerfil]}
                                </Typography>
                                <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mb: 1
                      }}>
                                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                    Avance del perfil
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                    {progresoPerfil}%
                                  </Typography>
                                </Box>
                                <LinearProgress variant="determinate" value={progresoPerfil} color={progresoPerfil === 100 ? 'success' : 'primary'} sx={{ height: 6, borderRadius: 1 }} />
                              </Box>
                            </Grid>
                            {mensajePasoIncompleto && <Grid item xs={12}>
                              <Typography variant="body2" sx={{
                      mb: 2,
                      color: '#d32f2f',
                      fontWeight: 700
                      }}>
                                {mensajePasoIncompleto}
                              </Typography>
                            </Grid>}
                            {pasoPerfil === 0 && <>
                            <Grid item xs={12} sm={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Campos Generales</Divider>
                                <Typography variant="body2" sx={{
                m: '0 0 2rem 0',
                color: 'silver'
              }}>Información general de la cuenta, selecciona para editar.</Typography>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">badge</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.person_code || "----"} secondary="Identidad" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton onClick={() => {
                  set_moduloEditarActivo('cambiarpass');
                  set_openEditarCampos(true);
                }}>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">key</span>
                                    </ListItemIcon>
                                    <ListItemText primary={"*************"} secondary="Cambiar contraseña" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">{usuarioDetalle.gender === 'H' ? "male" : 'female'}</span>
                                    </ListItemIcon>
                                    <ListItemText primary={nombreGeneros[usuarioDetalle.gender] || '----'} secondary="Genero" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.realname || "----"} secondary="Primer nombre" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.midname || "----"} secondary="Segundo nombre" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.midname2 || "----"} secondary="Primer apellido" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.surname || "----"} secondary="Segundo apellido" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            
                            
                            
                            
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton onClick={() => {
                  set_moduloEditarActivo('telefono');
                  set_openEditarCampos(true);
                }}>
                                        <ListItemIcon>
                                            <span className="material-symbols-outlined">smartphone</span>
                                        </ListItemIcon>
                                        <ListItemText primary={usuarioDetalle.mob_phone || "----"} secondary="Teléfono" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                        <ListItemIcon>
                                            <span className="material-symbols-outlined">mail</span>
                                        </ListItemIcon>
                                        <ListItemText primary={usuarioDetalle.email || "----"} secondary={<>{usuarioDetalleFullR.MailEst === "CMP" ? "Correo (Confirmado)" : "Correo (Sin confirmar)"}</>} />
                                    </ListItemButton>
                                </List>
                                <ConfirmarCorreo estadoMail={usuarioDetalleFullR.MailEst} nombreMail={usuarioDetalle.email} />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <List>
                                    <ListItemButton>
                                        <ListItemIcon>
                                            <span className="material-symbols-outlined">child_care</span>
                                        </ListItemIcon>
                                        <ListItemText primary={moment(usuarioDetalle.birthday).format('LL') || "----"} secondary="Fecha de nacimiento" />
                                    </ListItemButton>
                                </List>
                            </Grid>
                            </>}
                            {pasoPerfil === 1 && <>
                            <Grid item xs={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Información bancaria y de ingresos</Divider>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                            <List>
                            <ListItemButton id="campo-Tipo de ingreso" sx={estiloCampoFaltante('Tipo de ingreso')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('tipoingreso');
                    set_openEditarCampos(true);
                  } else {
                    alert("Este campo está deshabilitado.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                <ListItemIcon>
                                    <span className="material-symbols-outlined">payments</span>
                                </ListItemIcon>
                                <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.income_status || "----"} secondary="* Tipo de ingreso" />

                            </ListItemButton>
                        </List>

                            </Grid>
                            
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Banco" sx={estiloCampoFaltante('Banco')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('banco');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">account_balance</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.bank ? sacarNombreBanco(usuarioDetalle.bank) : "----"} secondary={"* Banco"} />

                                </ListItemButton>
                            </List>

                            </Grid>

                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Estado civil" sx={estiloCampoFaltante('Estado civil')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('estadocivil');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">mail</span>
                                    </ListItemIcon>
                                    <ListItemText primary={apiCamposConstructor.marital_status?.values[usuarioDetalle.marital_status] || "----"} secondary="* Estado civil" />

                                </ListItemButton>
                            </List>

                            </Grid>

                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Ingreso mensual" sx={estiloCampoFaltante('Ingreso mensual')} onClick={() => {
                  if (usuarioDetalle.status === "0" && (!usuarioDetalle.income || parseInt(usuarioDetalle.income) <= 0)) {
                    set_moduloEditarActivo('income');
                    set_openEditarCampos(true);
                  } else {
                    alert("Este campo ya está lleno y no se puede editar.");
                  }
                }} disabled={usuarioDetalle.status === "1" || usuarioDetalle.income && parseInt(usuarioDetalle.income) > 0} // Deshabilita si income ya está lleno
                style={{
                  cursor: usuarioDetalle.status === "1" || usuarioDetalle.income && parseInt(usuarioDetalle.income) > 0 ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" || usuarioDetalle.income && parseInt(usuarioDetalle.income) > 0 ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">account_balance_wallet</span>
                                    </ListItemIcon>
                                    <ListItemText primary={parseInt(usuarioDetalle.income) >= 1 ? "L " + numeral(usuarioDetalle.income).format('0,0.[00]') : "----"} secondary="* Ingreso mensual" />

                                </ListItemButton>
                            </List>

                            </Grid>
                            </>}
                            {pasoPerfil === 2 && <>
                            <Grid item xs={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Situación personal y vivienda</Divider>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                            <List>
                              <ListItemButton id="campo-Casa" sx={estiloCampoFaltante('Casa')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('vivienda');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">home</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.home_status || "----"} secondary="* Casa" />

                                </ListItemButton>
                            </List>

                            </Grid>
                            
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Ubicación domicilio" sx={estiloCampoFaltante('Ubicación domicilio')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('ubicacion');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">location_on</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={(usuarioDetalle.region || '----') + ", " + (usuarioDetalle.county || '----') + ", " + (usuarioDetalle.city || '----')} secondary="* Ubicación domicilio" />

                                </ListItemButton>
                            </List>

                            </Grid>

                            {/** INICIO Bloquea la edicion en tipo de dependientes si numero de dependientes es 0 **/}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Número de dependientes" sx={estiloCampoFaltante('Número de dependientes')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('numerodependientes');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">group_add</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.dependents || "-----"} secondary="* Número de dependientes" />

                                </ListItemButton>
                            </List>

                            </Grid>

                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Tipo de dependientes" sx={estiloCampoFaltante('Tipo de dependientes')} onClick={() => {
                  if (usuarioDetalle.status === "0" && usuarioDetalle.dependents > 0) {
                    set_moduloEditarActivo('dependendeti');
                    set_openEditarCampos(true);
                  } else {
                    if (usuarioDetalle.dependents <= 0) {
                      alert("No tienes dependientes registrados.");
                    } else {
                      alert("Esta opción está deshabilitada.");
                    }
                  }
                }} disabled={usuarioDetalle.status === "1" || usuarioDetalle.dependents <= 0} // Deshabilita si status es "1" o no hay dependientes
                style={{
                  cursor: usuarioDetalle.status === "1" || usuarioDetalle.dependents <= 0 ? "not-allowed" : "pointer",
                  // Cambia el cursor según el estado
                  opacity: usuarioDetalle.status === "1" || usuarioDetalle.dependents <= 0 ? 0.5 : 1 // Hace que el botón se vea deshabilitado
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.dependents > 0 ? usuarioDetalle.dependents_who || "-----" : "No tengo dependientes"} secondary="* Tipo de dependientes" />

                                </ListItemButton>
                            </List>


                            </Grid>
                            {/** FIN Bloquea la edicion en tipo de dependientes si numero de dependientes es 0 **/}

                            
                            </>}
                            {pasoPerfil === 3 && <>
                            <Grid item xs={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Formación y empleo</Divider>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                            <List>
                              <ListItemButton id="campo-Grado educativo" sx={estiloCampoFaltante('Grado educativo')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('gradoeducativo');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">school</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.education ? apiCamposConstructor.education?.values[usuarioDetalle.education] : "-----"} secondary="* Grado educativo" />

                                </ListItemButton>
                            </List>

                            </Grid>

                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Lugar de trabajo" sx={estiloCampoFaltante('Lugar de trabajo')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('lugartrabajo');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">apartment</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.workplace || "----"} secondary="* Nombre Empresa o Negocio" />

                                </ListItemButton>
                            </List>

                            </Grid>
                            {/* Ejemplo de camposs trabajo */}
                            {/* posicion de trabajo  */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Posición de trabajo" sx={estiloCampoFaltante('Posición de trabajo')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('posiciontrabajo');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">apartment</span>
                                    </ListItemIcon>
                                    <ListItemText primary={usuarioDetalle.workplace_position || "----"} secondary="* Posición de trabajo" />

                                </ListItemButton>
                            </List>

                            </Grid>

                            {/* Departamento donde se ubica el trabajo */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Ubicación empleo" sx={estiloCampoFaltante('Ubicación empleo')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('ubicaciontrabajo');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">location_on</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={(usuarioDetalle.work_region || '----') + ", " + (usuarioDetalle.work_county || '----') + ", " + (usuarioDetalle.workplace_address || '----')} secondary="* Ubicación empleo" />

                                </ListItemButton>
                            </List>

                            </Grid>
                            
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Antigüedad laboral" sx={estiloCampoFaltante('Antigüedad laboral')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('antiguedadlaboral');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">work</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.work_experience ? moment(usuarioDetalle.work_experience).calendar() + " (" + moment(usuarioDetalle.work_experience).fromNow('Y') + ")" : "----"} secondary="* Antigüedad laboral" />

                                </ListItemButton>
                            </List>
                            </Grid>


                            </>}
                            {pasoPerfil === 4 && <>
                            {/* Seccion de Referencias Personales */}
                            <Grid item xs={12} sm={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Referencias Personales</Divider>
                                <Typography variant="body2" sx={{
                m: '0 0 2rem 0',
                color: 'silver'
              }}>Comparte el contacto de un amigo, familiar, vecino o conocido.</Typography>
                            </Grid>

                            {/* Tipo Referencia personal */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Tipo de referencia personal" sx={estiloCampoFaltante('Tipo de referencia personal')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('tiporeferenciapersonal');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">home</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_tipo_per || "----"} secondary="* Tipo referencia personal" />

                                </ListItemButton>
                            </List>
                            </Grid>
                            
                            {/* Referencia personal */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Nombre de referencia personal" sx={estiloCampoFaltante('Nombre de referencia personal')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('referenciapersonal');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_nom_per || "----"} secondary="* Nombre referencia personal" />

                                </ListItemButton>
                            </List>
                            </Grid>

                            {/* Numero telefono referencia personal */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Teléfono de referencia personal" sx={estiloCampoFaltante('Teléfono de referencia personal')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('celularreferenciapersonal');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">phone</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_tel_per || "----"} secondary="* Celular referencia personal" />

                                </ListItemButton>
                            </List>
                            </Grid>

                            {/* Correo referencia personal */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Correo de referencia personal" sx={estiloCampoFaltante('Correo de referencia personal')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('correoreferenciapersonal');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">mail</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'none'
                  }} primary={usuarioDetalle.ref_correo_per || "----"} secondary="* Correo referencia personal" />

                                </ListItemButton>
                            </List>
                            </Grid>


                            </>}
                            {pasoPerfil === 5 && <>
                            {/* Seccion de Referencias Laborales  */}
                            <Grid item xs={12} sm={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Referencias Laborales</Divider>
                                <Typography variant="body2" sx={{
                m: '0 0 2rem 0',
                color: 'silver'
              }}>Comparte el contacto de un compañero de trabajo, jefe o cliente.</Typography>
                            </Grid>

                            {/* Tipo Referencia laboral */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Tipo de referencia laboral" sx={estiloCampoFaltante('Tipo de referencia laboral')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('tiporeferencialaboral');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">work</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_tipo_lab || "----"} secondary="* Tipo referencia laboral" />

                                </ListItemButton>
                            </List>
                            </Grid>

                            {/* Referencia laboral nombre */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Nombre de referencia laboral" sx={estiloCampoFaltante('Nombre de referencia laboral')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('referencialaboral');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">person</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_nom_lab || "----"} secondary="* Nombre referencia laboral" />

                                </ListItemButton>
                            </List>
                            </Grid>

                            {/* Numero telefono referencia laboral */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Teléfono de referencia laboral" sx={estiloCampoFaltante('Teléfono de referencia laboral')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('celularreferencialaboral');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">phone</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'capitalize'
                  }} primary={usuarioDetalle.ref_tel_lab || "----"} secondary="* Celular referencia laboral" />

                                </ListItemButton>
                            </List>
                            </Grid>

                            {/* Correo referencia laboral */}
                            <Grid item xs={12} sm={6}>
                            <List>
                                <ListItemButton id="campo-Correo de referencia laboral" sx={estiloCampoFaltante('Correo de referencia laboral')} onClick={() => {
                  if (usuarioDetalle.status === "0") {
                    set_moduloEditarActivo('correoreferencialaboral');
                    set_openEditarCampos(true);
                  } else {
                    alert("Esta opción está deshabilitada.");
                  }
                }} disabled={usuarioDetalle.status === "1"} // Deshabilita el botón si status es "1"
                style={{
                  cursor: usuarioDetalle.status === "1" ? "not-allowed" : "pointer",
                  // Cambia el cursor cuando está deshabilitado
                  opacity: usuarioDetalle.status === "1" ? 0.5 : 1 // Hace que el botón se vea deshabilitado con menor opacidad
                }}>

                                    <ListItemIcon>
                                        <span className="material-symbols-outlined">mail</span>
                                    </ListItemIcon>
                                    <ListItemText primaryTypographyProps={{
                    textTransform: 'none'
                  }} primary={usuarioDetalle.ref_correo_lab || "----"} secondary="* Correo referencia laboral" />

                                </ListItemButton>
                            </List>
                            </Grid>


                            </>}
                            {pasoPerfil === 6 && <>
                            <Grid item xs={12} sm={12}>
                                <Divider textAlign="left" sx={estiloTituloSeccion}>Verificación de identidad</Divider>
                                <Typography variant="body2" sx={{
                m: '0 0 2rem 0',
                color: 'silver'
              }}>Completa la verificación para continuar con el envío de tu perfil.</Typography>
                            </Grid>

                            {diditAprobado ? (
                              <Grid item xs={12}>
                                <Box role="status" aria-live="polite" sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 2,
                                  p: { xs: 2, sm: 3 },
                                  border: '1px solid #81c784',
                                  borderRadius: 1,
                                  backgroundColor: '#edf7ed'
                                }}>
                                  <Box sx={{
                                    width: 44,
                                    height: 44,
                                    flex: '0 0 44px',
                                    display: 'grid',
                                    placeItems: 'center',
                                    borderRadius: '50%',
                                    color: '#fff',
                                    backgroundColor: '#2e7d32'
                                  }}>
                                    <span className="material-symbols-outlined" aria-hidden="true">verified</span>
                                  </Box>
                                  <Box>
                                    <Typography variant="subtitle1" sx={{ color: '#1b5e20', fontWeight: 700 }}>
                                      Identidad verificada
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#2e7d32' }}>
                                      Tu verificación fue aprobada. Puedes continuar con el envío de tu perfil.
                                    </Typography>
                                  </Box>
                                </Box>
                              </Grid>
                            ) : (
                              <Grid item xs={12}>
                                <Box sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  textAlign: 'center',
                                  gap: 1.5,
                                  p: { xs: 3, sm: 4 },
                                  border: `1px solid ${mensajeErrorIdentidad ? '#ef9a9a' : '#b6c8ef'}`,
                                  borderRadius: 1,
                                  backgroundColor: mensajeErrorIdentidad ? '#fff4f4' : '#f4f7ff'
                                }}>
                                  {mensajeErrorIdentidad
                                    ? <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: '3rem', color: '#d32f2f' }}>error</span>
                                    : diditPendiente
                                      ? <CircularProgress size={32} />
                                      : <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: '3rem', color: '#3157a4' }}>verified_user</span>}
                                  <Typography variant="h6" sx={{ fontWeight: 700, color: mensajeErrorIdentidad ? '#b71c1c' : 'inherit' }}>
                                    {mensajeErrorIdentidad ? (estadoDidit === 'unknown' ? 'No se pudo consultar la verificación' : 'No se pudo verificar tu identidad') : estadoDidit === 'Abandoned' ? 'Verificación incompleta' : diditPendiente ? textoEstadoDidit : 'Verifica tu identidad'}
                                  </Typography>
                                  <Typography variant="body2" role={mensajeErrorIdentidad ? 'alert' : undefined} sx={{ maxWidth: 480, color: mensajeErrorIdentidad ? '#b71c1c' : 'inherit' }}>
                                    {mensajeErrorIdentidad || (estadoDidit === 'Abandoned'
                                      ? 'La verificación se interrumpió antes de completarse. Puedes reiniciarla para continuar.'
                                      : diditPendiente
                                      ? 'Estamos esperando el resultado. Puedes continuar cuando recibamos la respuesta.'
                                      : 'Autoriza el proceso y sigue las instrucciones para tomar y enviar tus fotos de identidad.')}
                                  </Typography>
                                  {diditAttemptsRemaining !== null && !diditAprobado && <Typography variant="body2" sx={{ color: diditAttemptsRemaining === 0 ? '#b71c1c' : 'text.secondary' }}>
                                    {`Intentos disponibles: ${diditAttemptsRemaining}.`}
                                  </Typography>}
                                  {diditCanRetry !== null && <Typography variant="body2">{diditCanRetry ? 'El servidor permite reintentar.' : 'El servidor no permite reintentar por ahora.'}</Typography>}
                                  {diditRetryAfter !== null && diditRetryAfter > 0 && <Typography variant="body2">{`Tiempo de espera indicado: ${diditRetryAfter} segundos. Consulta el estado nuevamente después de ese tiempo.`}</Typography>}
                                  <Button
                                    id="campo-Verificación de identidad"
                                    variant="contained"
                                    size="large"
                                    disabled={(faltanDatosPrevios && estadoDidit !== 'unknown') || diditPendiente || (estadoDidit !== 'unknown' && (diditAttemptsRemaining === 0 || diditCanRetry === false || diditRetryAfter > 0)) || (estadoDidit === 'Approved' && !diditAprobado)}
                                    onClick={() => {
                                      if (estadoDidit === 'unknown') {
                                        set_estadoDidit('checking');
                                        setRevisionDidit(value => value + 1);
                                        return;
                                      }
                                      actualizarErrorVerificacion('');
                                      set_moduloEditarActivo('didit');
                                      set_openEditarCampos(true);
                                    }}
                                    startIcon={<span className="material-symbols-outlined">photo_camera</span>}
                                    sx={{ mt: 1, px: 3, py: 1.25, fontWeight: 700 }}
                                  >
                                    {estadoDidit === 'Abandoned' ? 'Reiniciar verificación' : estadoDidit === 'unknown' ? 'Consultar estado' : diditAttemptsRemaining === 0 ? 'Intentos agotados' : diditCanRetry === false ? 'Reintento no disponible' : mensajeErrorIdentidad ? 'Reintentar verificación' : 'Iniciar verificación'}
                                  </Button>
                                  {!diditPendiente && (diditCanRetry === false || diditRetryAfter > 0) && <Button onClick={() => {
                                    set_estadoDidit('checking');
                                    setRevisionDidit(value => value + 1);
                                  }}>Consultar estado</Button>}
                                </Box>
                              </Grid>
                            )}
                            <Grid id="validacion-datos" item xs={12} sm={12}>
                              <Divider textAlign="left" sx={estiloTituloSeccion}>Validación de datos</Divider>
                                <Typography variant="body2" sx={{
                m: '0 0 2rem 0',
                color: 'silver'
              }}>Una vez finalices de completar tus datos, podrás enviarlos para su validación.</Typography>
                                {errorConfirmacionRevision && <Typography role="alert" variant="body2" sx={{ mb: 2, color: '#d32f2f' }}>{errorConfirmacionRevision}</Typography>}
                                {!tieneTodosCamposObligatoriosHechos() && <Typography component="button" variant="body2" onClick={irAlPrimerCampoFaltante} sx={{
                mb: 2,
                color: '#d32f2f',
                display: 'block',
                width: '100%',
                border: 0,
                padding: 0,
                background: 'transparent',
                textAlign: 'left',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}>
                                    Para continuar es necesario que completes los campos: {obtenerCamposFaltantes().join(', ')}.
                                </Typography>}
                                  {['CHECKING', 'PENDING', 'PROCESSING'].includes(estadoEnvioPerfil) && <Typography role="status" variant="body2" sx={{ mb: 2, color: '#ed6c02' }}>Procesando</Typography>}
                                  {estadoEnvioPerfil === 'COMPLETED' && <Typography role="status" variant="body2" sx={{ mb: 2, color: '#2e7d32' }}>{cambiosGuardados ? 'Guardaste cambios después del último envío. Puedes enviar el perfil nuevamente.' : 'Solicitud enviada correctamente.'}</Typography>}
                                  {estadoEnvioPerfil === 'FAILED' && <Typography role="status" variant="body2" sx={{ mb: 2, color: '#ed6c02' }}>El procesamiento tuvo un fallo temporal. El servidor está reintentando y actualizaremos el estado automáticamente.</Typography>}
                                  {estadoEnvioPerfil === 'FAILED_SUPPORT' && <>
                                    <Typography role="alert" variant="body2" sx={{ mb: 1, color: '#d32f2f' }}>El servidor no pudo recuperar el procesamiento después de 5 minutos. Contacta a soporte; tu perfil no se volverá a enviar automáticamente.</Typography>
                                    <Button onClick={consultarEnvioPerfil} variant="outlined" size="small" sx={{ mb: 2 }}>Actualizar estado</Button>
                                  </>}
                                  {estadoEnvioPerfil === 'NEEDS_RECONCILIATION' && <Typography role="alert" variant="body2" sx={{ mb: 2, color: '#d32f2f' }}>El procesamiento requiere revisión de soporte. Contacta a soporte.</Typography>}
                                  {estadoEnvioPerfil === 'UNAVAILABLE' && <Typography role="alert" variant="body2" sx={{ mb: 2, color: '#d32f2f' }}>No se pudo consultar el estado del envío. Volveremos a consultarlo sin enviar tus datos nuevamente.</Typography>}
                                  {tieneTodosCamposObligatoriosHechos() && !perfilModificado && !diditAprobado && !datosEnviadosArevision && <Typography variant="body2" sx={{ mb: 2, color: '#d32f2f' }}>
                                    Actualiza y guarda al menos un dato de tu perfil antes de enviarlo a validar.
                                  </Typography>}
                            </Grid>

                           {/* // Modifica el botón existente y agrega el modal justo después */}
                            <Grid item xs={12} sm={12} sx={{
              textAlign: 'center',
              mt: 2
            }}>
                                <Button variant="contained" sx={{
                backgroundColor: '#4caf50',
                color: '#fff',
                '&:hover': {
                  backgroundColor: '#45a049'
                }
              }} onClick={() => setOpenConfirmModal(true)} // Abre el modal al hacer clic
              disabled={!tieneTodosCamposObligatoriosHechos() || (!perfilModificado && !diditAprobado) || datosEnviadosArevision || envioBloqueado}
              >
                                    {estadoEnvioPerfil === 'COMPLETED' && !cambiosGuardados ? 'Perfil enviado a validar' : ['CHECKING', 'PENDING', 'PROCESSING', 'FAILED'].includes(estadoEnvioPerfil) ? 'Procesando' : 'Enviar a validar mis datos'}
                                </Button>

                                {/* Modal de confirmación */}
                                 <Dialog open={openConfirmModal} onClose={() => {
                                  if (!enviandoValidacion) setOpenConfirmModal(false);
                                }}>
                                <DialogTitle>Confirmación</DialogTitle>
                                <DialogContent>
                                    <Typography>
                                        ¿Estás seguro que deseas enviar tus datos a validar?
                                    </Typography>
                                    {errorValidacion && <Typography color="error" sx={{ mt: 2 }}>{errorValidacion}</Typography>}
                                </DialogContent>
                                <DialogActions sx={{
                                  flexDirection: 'row-reverse',
                                  justifyContent: 'flex-start',
                                  gap: 1
                                }}>
                                    <Button onClick={confirmarValidacionPerfil} disabled={enviandoValidacion} variant="contained" color="primary">
                                        {enviandoValidacion ? "Validando..." : "Confirmo"}
                                    </Button>

                                    <Button onClick={() => setOpenConfirmModal(false)} disabled={enviandoValidacion} variant="contained" color="warning">

                                        Cancelar
                                    </Button>
                                </DialogActions>
                            </Dialog>

                            {/* MODAL ÉXITO – debe estar FUERA del confirmación */}
                            <Dialog open={successDialogOpen} onClose={() => {}} disableEscapeKeyDown>

                              <DialogTitle>Evaluación completada</DialogTitle>
                                <DialogContent>
                                    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" mt={2}>
                                        <span className="material-symbols-outlined" style={{
                      fontSize: "4rem",
                      color: "#4caf50"
                    }}>
                                            check_circle
                                        </span>
                                        <Typography mt={2}>
                                          La evaluación terminó. Pulsa el botón para enviar tu perfil a revisión.
                                        </Typography>
                                        {errorConfirmacionRevision && <Typography color="error" sx={{ mt: 2 }}>{errorConfirmacionRevision}</Typography>}
                                    </Box>
                                </DialogContent>

                               <DialogActions>
                                    <Button variant="contained" onClick={finalizarEnvioRevision} disabled={enviandoConfirmacionRevision}>
                                      {enviandoConfirmacionRevision ? "Enviando..." : "Enviar perfil a validar"}
                                    </Button>
                                </DialogActions>
                            </Dialog>
                            </Grid>
                              </>}
                              <Grid item xs={12} sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mt: 3
                      }}>
                                <Button disabled={pasoPerfil === 0} onClick={() => cambiarPasoPerfil(pasoPerfil - 1)} variant="outlined">
                                  Anterior
                                </Button>
                                {pasoPerfil < pasosPerfil.length - 1 && <Button onClick={avanzarPasoPerfil} variant="contained"
                                  disabled={enviandoValidacion || (pasoPerfil === 5 && (sinCambiosDesdeEnvio || rechazadoSinCambios))}>
                                  {enviandoValidacion ? 'Validando...' : 'Siguiente'}
                                </Button>}
                              </Grid>
                              {pasoPerfil === 5 && (sinCambiosDesdeEnvio || rechazadoSinCambios) && <Grid item xs={12}>
                                <Typography variant="body2" sx={{ mt: 2, color: '#d32f2f', fontWeight: 700, textAlign: 'right' }}>
                                  Debes actualizar al menos un dato para poder dar clic en Siguiente.
                                  {rechazadoSinCambios && <>
                                    {' '}Por ahora no fue posible aprobar tu préstamo. Para más detalles{' '}
                                    <a href="https://www.arani.hn/erroresperfil.php" target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2', textDecoration: 'underline' }}>haz clic aquí</a>.
                                  </>}
                                </Typography>
                              </Grid>}
                            {/* <Grid item xs={12} sm={6}>
                             <List>
                             <ListItemButton onClick={()=>{set_moduloEditarActivo('documentos'); set_openEditarCampos(true);}}>
                             <ListItemIcon>
                             <span className="material-symbols-outlined">attachment</span>
                             </ListItemIcon>
                             <ListItemText primaryTypographyProps={{textTransform: 'capitalize'}} primary={"Documentos"} secondary="Adjuntar" />
                             </ListItemButton>
                             </List>
                             </Grid> */}
                            
                        </Grid>
                    </Box>}
                </Paper>
                <TerminarRegistro open={openterminarreg} cerrar={() => {
        set_openterminarreg(false);
      }} todosaliobienfn={reiniciarpantalla} />
                <Dialog onClose={() => {
              if (!subiendoRecibo) set_openEditarCampos(false);
      }} open={openEditarCampos}>
                    <DialogContent>
                        {moduloEditarActivo === 'nombres' && <FormEditNombres cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} />}
                        {moduloEditarActivo === 'income' && <FormEditIncome cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'telefono' && <FormEditTelefono cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} />}
                        {moduloEditarActivo === 'tipoingreso' && <FormEditTipoIngreso cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} apiCamposConstructor={apiCamposConstructor} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'estadocivil' && <FormEditEstadoCivil cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} apiCamposConstructor={apiCamposConstructor} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'ubicacion' && <FormEditUbicacion cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalleFullR={usuarioDetalleFullR} />}
                        {moduloEditarActivo === 'vivienda' && <FormEditVivienda cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} apiCamposConstructor={apiCamposConstructor} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'lugartrabajo' && <FormEditLugarTrabajo cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'numerodependientes' && <FormEditNumeroDependientes cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'dependendeti' && <FormEditDependeti cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'gradoeducativo' && <FormEditGradoEducativo cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} apiCamposConstructor={apiCamposConstructor} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'antiguedadlaboral' && <FormEditAntiguedadLaboral cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'tiporeferenciapersonal' && <FormEditTipoReferenciaPersonal cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'referenciapersonal' && <FormEditReferenciaPersonal cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'celularreferenciapersonal' && <FormEditReferenciaTelefono cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'correoreferenciapersonal' && <FormEditCorreoReferenciaPersonal cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'tiporeferencialaboral' && <FormEditTipoReferenciaLaboral cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'referencialaboral' && <FormEditReferenciaLaboral cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'celularreferencialaboral' && <FormEditReferenciaTelefonoLaboral cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'correoreferencialaboral' && <FormEditCorreoReferenciaLaboral cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        
                        {/* {(moduloEditarActivo === 'documentos') && <FormEditDocumentos cerrar={()=>{set_openEditarCampos(false)}} usuarioFiles={usuarioFiles} reiniciarpantalla={reiniciarpantalla} />} */}
                        {moduloEditarActivo === 'cambiarpass' && <FormCambiarClave cerrar={() => {
            set_openEditarCampos(false);
          }} usuarioFiles={usuarioFiles} reiniciarpantalla={reiniciarpantalla} />}
                        {moduloEditarActivo === 'banco' && <FormCambiarBanco cerrar={() => {
            set_openEditarCampos(false);
          }} usuarioFiles={usuarioFiles} reiniciarpantalla={reiniciarpantalla} apiCamposConstructor={apiCamposConstructor} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'didit' && <DiditKyc sid={gContext.logeado?.token} onApproved={() => setRevisionDidit(value => value + 1)} initialAttemptsRemaining={diditAttemptsRemaining} onAttemptsUpdate={actualizarIntentosDidit} onFlowComplete={() => {
            set_openEditarCampos(false);
            set_moduloEditarActivo('');
            set_pasoPerfil(6);
            set_mensajePasoIncompleto('');
            set_estadoDidit('checking');
            setRevisionDidit(value => value + 1);
          }} initialError={errorVerificacion} onError={message => {
            actualizarErrorVerificacion(message);
          }} onClose={message => {
            if (message) {
              actualizarErrorVerificacion(message);
            }
            set_openEditarCampos(false);
          }} />}
                        {moduloEditarActivo === 'posiciontrabajo' && <FormEditWorkplacePosition cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalle={usuarioDetalle} />}
                        {moduloEditarActivo === 'ubicaciontrabajo' && <FormEditUbicacionTrabajo cerrar={() => {
            set_openEditarCampos(false);
          }} reiniciarpantalla={reiniciarpantalla} usuarioDetalleFullR={usuarioDetalleFullR} />}
                        </DialogContent>
                </Dialog>
                

                {/* Modal */}
                <Dialog className="miDialogo" open={open} // El diálogo se mostrará si 'open' es true
      onClose={handleClose} // Cuando se cierra el diálogo, llamamos a la función 'handleClose'
      aria-labelledby="alert-dialog-title" aria-describedby="alert-dialog-description" style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>

                    <Box display="flex" justifyContent="center" alignItems="center">
                        <img src={`${process.env.PUBLIC_URL}/logosi.jpg`} alt="Logo" />
                    </Box>
                    <DialogTitle id="alert-dialog-title" style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          fontWeight: 'bold'
        }}>{"¡Felicidades!"}</DialogTitle>
                    <DialogContent>
                        <DialogContentText className="miDialogoTexto" id="alert-dialog-description" style={{
            color: 'white',
            textAlign: 'center'
          }}>
                            Has completado tu perfil con exito. <br /> Procederemos a revisarlo para que puedes aplicar a tu prestamo lo antes posible.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions className="miDialogoAcciones" style={{
          display: 'flex',
          justifyContent: 'center'
        }}>
                        <Button className="miDialogoBoton" onClick={handleClose} to="/main" color="primary" autoFocus style={{
            background: 'white',
            alignContent: 'center',
            fontSize: '12px',
            borderRadius: '20px',
            width: '200px'
          }}>
                        Inicio
                        </Button>
                    </DialogActions>
                </Dialog>
                <BarraFinal />
            </Box>
        </Container>;
}
export default Perfil;

//Editar Antiguedad Laboral
function FormEditAntiguedadLaboral({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputFechaIngresoTrabajo, set_inputFechaIngresoTrabajo] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.work_experience : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputFechaIngresoTrabajo(nuevoValor) {
    let valor = nuevoValor;
    let validado = false;
    if (nuevoValor?.$d) {
      validado = true;
    }
    set_inputFechaIngresoTrabajo({
      validado: validado,
      valor: valor,
      blur: inputFechaIngresoTrabajo.blur
    });
  }
  useEffect(() => {
    if (inputFechaIngresoTrabajo?.validado) {
      set_validado(true);
    } else {
      set_validado(false);
    }
  }, [inputFechaIngresoTrabajo]);
  function formatFecha(fecha) {
    if (fecha?.$d) {
      const date = new Date(fecha.$d);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    return fecha; // Return the raw value if it's already formatted
  }
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    const fechaFormateada = formatFecha(inputFechaIngresoTrabajo.valor);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          work_experience: fechaFormateada
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5" sx={{}}>Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa la antiguedad laboral.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                            <Grid item xs={12} sm={12}>
                    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={"es"}>
                        <DatePicker fullWidth
          // onClose={()=>{set_inputFechaIngresoTrabajo({...inputFechaIngresoTrabajo, blur: true})}}
          openTo="year" maxDate={moment().subtract(1, 'years')._d} minDate={moment().subtract(20, 'years')._d} label="Inicio de labores" value={inputFechaIngresoTrabajo.valor} onChange={handleChange_inputFechaIngresoTrabajo} renderInput={params => <TextField {...params} autoComplete="off" onBlur={() => {
            set_inputFechaIngresoTrabajo({
              ...inputFechaIngresoTrabajo,
              blur: true
            });
          }} fullWidth required error={!inputFechaIngresoTrabajo.validado && inputFechaIngresoTrabajo.blur} />} />

                    </LocalizationProvider>
                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={validado && !enviandoForm ? false : true} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>{enviandoForm ? "Enviando...." : "Guardar cambios"}</Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Editar Tipo Referencia Laboral
function FormEditTipoReferenciaPersonal({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefTipoPer, set_inputRefTipoPer] = useState({
    valor: usuarioDetalle?.ref_tipo_per || '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefTipoPer(event) {
    const valor = event.target.value;
    const validado = valor.length > 0; // Validar que no esté vacío
    set_inputRefTipoPer({
      valor: valor,
      validado: validado,
      textoAyuda: validado ? "" : "Este campo es obligatorio.",
      blur: inputRefTipoPer.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefTipoPer.validado);
  }, [inputRefTipoPer]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_tipo_per: inputRefTipoPer.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Selecciona el tipo de referencia personal.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField select fullWidth label="Tipo referencia personal" value={inputRefTipoPer.valor} onChange={handleChange_inputRefTipoPer} onBlur={() => set_inputRefTipoPer({
          ...inputRefTipoPer,
          blur: true
        })} required error={!inputRefTipoPer.validado && inputRefTipoPer.blur} helperText={!inputRefTipoPer.validado && inputRefTipoPer.blur ? inputRefTipoPer.textoAyuda : ""}>

                        <MenuItem value="">Seleccione una opción</MenuItem>
                        <MenuItem value="amigo">Amigo/a</MenuItem>
                        <MenuItem value="vecino">Vecino/a</MenuItem>
                        <MenuItem value="conocido">Conocido/a</MenuItem>
                        <MenuItem value="esposo">Esposo/a</MenuItem>
                        <MenuItem value="hijo">Hijo/a</MenuItem>
                        <MenuItem value="hermano">Hermano/a</MenuItem>
                        <MenuItem value="papa_mama">Papá/Mamá</MenuItem>
                    </TextField>
                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={!validado || enviandoForm} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Editar referencia personal 
function FormEditReferenciaPersonal({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefNomPer, set_inputRefNomPer] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.ref_nom_per : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefNomPer(event) {
    const valor = event.target.value;
    const validado = valor.trim().length > 0;
    set_inputRefNomPer({
      valor: valor,
      validado: validado,
      blur: inputRefNomPer.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefNomPer.validado);
  }, [inputRefNomPer]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_nom_per: inputRefNomPer.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el nombre de referencia personal.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Referencia personal" value={inputRefNomPer.valor} onChange={handleChange_inputRefNomPer} onBlur={() => set_inputRefNomPer({
          ...inputRefNomPer,
          blur: true
        })} required error={!inputRefNomPer.validado && inputRefNomPer.blur} helperText={!inputRefNomPer.validado && inputRefNomPer.blur ? "Este campo es obligatorio" : ""} />

                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={validado && !enviandoForm ? false : true} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

// Editar celular referencia personal 
function FormEditReferenciaTelefono({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefTelPer, set_inputRefTelPer] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.ref_tel_per : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefTelPer(event) {
    const valor = event.target.value;

    // Permitir solo números y limitar a 8 caracteres
    if (/^[0-9]*$/.test(valor) && valor.length <= 8) {
      const validado = valor.length === 8; // Validar que tenga exactamente 8 dígitos
      set_inputRefTelPer({
        valor: valor,
        validado: validado,
        blur: inputRefTelPer.blur
      });
    }
  }
  function handleKeyPress(event) {
    // Permitir solo números
    if (!/[0-9]/.test(event.key)) {
      event.preventDefault();
    }
  }
  useEffect(() => {
    set_validado(inputRefTelPer.validado);
  }, [inputRefTelPer]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_tel_per: inputRefTelPer.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el teléfono de referencia personal.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Teléfono referencia personal" value={inputRefTelPer.valor} onChange={handleChange_inputRefTelPer} onKeyPress={handleKeyPress} // Restringir entrada a números
        onBlur={() => set_inputRefTelPer({
          ...inputRefTelPer,
          blur: true
        })} required error={!inputRefTelPer.validado && inputRefTelPer.blur} helperText={!inputRefTelPer.validado && inputRefTelPer.blur ? "Debe ser un número de 8 dígitos" : ""} inputProps={{
          inputMode: 'numeric',
          pattern: '[0-9]*'
        }} // Restringir a números
        />
                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={!validado || enviandoForm} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Editar Correo referencia personal
function FormEditCorreoReferenciaPersonal({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefCorreoPer, set_inputRefCorreoPer] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.ref_correo_per.toLowerCase() : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefCorreoPer(event) {
    const valor = event.target.value.toLowerCase(); // Convertir siempre a minúsculas
    const validado = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor); // Validar formato de correo electrónico
    set_inputRefCorreoPer({
      valor: valor,
      validado: validado,
      blur: inputRefCorreoPer.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefCorreoPer.validado);
  }, [inputRefCorreoPer]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_correo_per: inputRefCorreoPer.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el correo de referencia personal.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Correo referencia personal" value={inputRefCorreoPer.valor} onChange={handleChange_inputRefCorreoPer} onBlur={() => set_inputRefCorreoPer({
          ...inputRefCorreoPer,
          blur: true
        })} required error={!inputRefCorreoPer.validado && inputRefCorreoPer.blur} helperText={!inputRefCorreoPer.validado && inputRefCorreoPer.blur ? inputRefCorreoPer.textoAyuda : ""} />

                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={validado && !enviandoForm ? false : true} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Edit Referencia tipo laboral
function FormEditTipoReferenciaLaboral({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefTipoLab, set_inputRefTipoLab] = useState({
    valor: usuarioDetalle?.ref_tipo_lab || '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefTipoLab(event) {
    const valor = event.target.value;
    const validado = valor.length > 0; // Validar que no esté vacío
    set_inputRefTipoLab({
      valor: valor,
      validado: validado,
      textoAyuda: validado ? "" : "Este campo es obligatorio.",
      blur: inputRefTipoLab.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefTipoLab.validado);
  }, [inputRefTipoLab]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_tipo_lab: inputRefTipoLab.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Selecciona el tipo de referencia laboral.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField select fullWidth label="Tipo referencia laboral" value={inputRefTipoLab.valor} onChange={handleChange_inputRefTipoLab} onBlur={() => set_inputRefTipoLab({
          ...inputRefTipoLab,
          blur: true
        })} required error={!inputRefTipoLab.validado && inputRefTipoLab.blur} helperText={!inputRefTipoLab.validado && inputRefTipoLab.blur ? inputRefTipoLab.textoAyuda : ""}>

                        <MenuItem value="">Seleccione una opción</MenuItem>
                        <MenuItem value="jefe">Jefe/a</MenuItem>
                        <MenuItem value="compañero">Compañero/a</MenuItem>
                        <MenuItem value="cliente">Cliente/a</MenuItem>
                    </TextField>
                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={!validado || enviandoForm} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Edit Referencia laboral
function FormEditReferenciaLaboral({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefNomLab, set_inputRefNomLab] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.ref_nom_lab : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefNomLab(event) {
    const valor = event.target.value;
    const validado = valor.trim().length > 0;
    set_inputRefNomLab({
      valor: valor,
      validado: validado,
      blur: inputRefNomLab.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefNomLab.validado);
  }, [inputRefNomLab]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_nom_lab: inputRefNomLab.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el nombre de referencia laboral.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Referencia laboral" value={inputRefNomLab.valor} onChange={handleChange_inputRefNomLab} onBlur={() => set_inputRefNomLab({
          ...inputRefNomLab,
          blur: true
        })} required error={!inputRefNomLab.validado && inputRefNomLab.blur} helperText={!inputRefNomLab.validado && inputRefNomLab.blur ? "Este campo es obligatorio" : ""} />

                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={validado && !enviandoForm ? false : true} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

// Editar celular referencia laboral
function FormEditReferenciaTelefonoLaboral({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefTelLab, set_inputRefTelLab] = useState({
    valor: usuarioDetalle?.ref_tel_lab || '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefTelLab(event) {
    const valor = event.target.value;

    // Permitir solo números y limitar a 8 caracteres
    if (/^[0-9]*$/.test(valor) && valor.length <= 8) {
      const refTelPer = usuarioDetalle?.ref_tel_per || ""; // Obtener el valor de ref_tel_per
      const esDiferenteDeRefTelPer = valor !== refTelPer; // Validar que no sea igual a ref_tel_per
      const validado = valor.length === 8 && esDiferenteDeRefTelPer; // Validar que tenga exactamente 8 dígitos y sea diferente
      set_inputRefTelLab({
        valor: valor,
        validado: validado,
        textoAyuda: !esDiferenteDeRefTelPer ? "El número no puede ser igual al de referencia personal." : "",
        blur: inputRefTelLab.blur
      });
    } else {
      set_inputRefTelLab({
        ...inputRefTelLab,
        valor: valor,
        validado: false,
        textoAyuda: "Debe ser un número de 8 dígitos."
      });
    }
  }
  function handleKeyPress(event) {
    // Permitir solo números
    if (!/[0-9]/.test(event.key)) {
      event.preventDefault();
    }
  }
  useEffect(() => {
    set_validado(inputRefTelLab.validado);
  }, [inputRefTelLab]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_tel_lab: inputRefTelLab.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el teléfono de referencia laboral.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Teléfono referencia laboral" value={inputRefTelLab.valor} onChange={handleChange_inputRefTelLab} onKeyPress={handleKeyPress} // Restringir entrada a números
        onBlur={() => set_inputRefTelLab({
          ...inputRefTelLab,
          blur: true
        })} required error={!inputRefTelLab.validado && inputRefTelLab.blur} helperText={!inputRefTelLab.validado && inputRefTelLab.blur ? inputRefTelLab.textoAyuda : ""} inputProps={{
          inputMode: 'numeric',
          pattern: '[0-9]*'
        }} // Restringir a números
        />
                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={!validado || enviandoForm} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

//Editar Correo referencia laboral
function FormEditCorreoReferenciaLaboral({
  cerrar,
  reiniciarpantalla,
  usuarioDetalle
}) {
  const gContext = useContext(AppContext);
  const [validado, set_validado] = useState(false);
  const [inputRefCorreoLab, set_inputRefCorreoLab] = useState({
    valor: gContext.usuarioDetalle ? gContext.usuarioDetalle.ref_correo_lab.toLowerCase() : '',
    validado: false,
    textoAyuda: "",
    blur: false
  });
  const [enviandoForm, set_enviandoForm] = useState(false);
  function handleChange_inputRefCorreoLab(event) {
    const valor = event.target.value.toLowerCase(); // Convertir siempre a minúsculas
    const refCorreoPer = usuarioDetalle?.ref_correo_per?.toLowerCase() || ""; // Obtener el correo de referencia personal
    const esDiferenteDeRefCorreoPer = valor !== refCorreoPer; // Validar que no sea igual a ref_correo_per
    const validado = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) && esDiferenteDeRefCorreoPer; // Validar formato y que sea diferente
    set_inputRefCorreoLab({
      valor: valor,
      validado: validado,
      textoAyuda: !esDiferenteDeRefCorreoPer ? "El correo no puede ser igual al de referencia personal." : "",
      blur: inputRefCorreoLab.blur
    });
  }
  useEffect(() => {
    set_validado(inputRefCorreoLab.validado);
  }, [inputRefCorreoLab]);
  function guardarDatos() {
    if (!validado) {
      return;
    }
    set_enviandoForm(true);
    axios.request({
      url: `${config.apiUrl}/api/app/putProfile.php`,
      method: "post",
      data: {
        sid: gContext.logeado?.token,
        array: {
          ref_correo_lab: inputRefCorreoLab.valor
        }
      }
    }).then(res => {
      set_enviandoForm(false);
      if (res.data.status === "ER") {}
      if (res.data.status === "ERS") {
        localStorage.removeItem('arani_session_id');
        gContext.set_logeado({
          estado: false,
          token: ''
        });
      }
      if (res.data.status === "OK") {
        reiniciarpantalla();
      }
    }).catch(err => {
      set_enviandoForm(false);
    });
  }
  return <Box>
            <Typography variant="h5">Editar</Typography>
            <Typography variant="body" sx={{
      mb: '1rem'
    }}>Ingresa el correo de referencia laboral.</Typography>
            <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2}>
                <Grid item xs={12} sm={12}>
                    <TextField fullWidth label="Correo referencia laboral" value={inputRefCorreoLab.valor} onChange={handleChange_inputRefCorreoLab} onBlur={() => set_inputRefCorreoLab({
          ...inputRefCorreoLab,
          blur: true
        })} required error={!inputRefCorreoLab.validado && inputRefCorreoLab.blur} helperText={!inputRefCorreoLab.validado && inputRefCorreoLab.blur ? inputRefCorreoLab.textoAyuda : ""} />

                </Grid>
                <Grid item xs={12} sm={12}>
                    <Button disabled={validado && !enviandoForm ? false : true} variant="contained" onClick={guardarDatos} sx={{
          mt: 1,
          mr: 1
        }}>
                        {enviandoForm ? "Enviando...." : "Guardar cambios"}
                    </Button>
                    <Button onClick={cerrar} sx={{
          mt: 1,
          mr: 1
        }}>Cerrar</Button>
                </Grid>
            </Grid>
        </Box>;
}

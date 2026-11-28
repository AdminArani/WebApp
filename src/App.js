import { Routes, Route, HashRouter, useNavigate } from "react-router-dom";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import RecuperarPass from './RecuperarPass.js';
import CambiarPass from './CambiarPass.js';
import Main from './Main.js';
import Registro from './Registro.js';
import Perfil from './Perfil.js';
import Login from './Login.js';
import Aplicar from './Aplicar.js';
import Aplicar2 from './Aplicar2.js';
import Plan from './Plan.js';
import PagosDirectos from './PagosDirectos.js';
import NoExiste from './NoExiste.js';
import Historial from './Historial.js';
import ValidarMail from './ValidarMail.js';
import { DIDIT_ERROR_STORAGE_KEY, DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY } from './funciones/diditApi';
import './App.css';
export const AppContext = createContext();

function DiditReturnRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const returnPath = localStorage.getItem(DIDIT_RETURN_PATH_KEY);
    if (returnPath && localStorage.getItem('arani_session_id')) {
      navigate(returnPath, { replace: true });
    }
  }, [navigate]);

  return null;
}

// Actualizador de versiones en el cliente
// ----------------------------------------------
// ----------------------------------------------
var versionJS = '0.3.1';
setInterval(() => {
  var time = new Date().getTime();
  axios.request({
    url: "./versionjs.txt?v=" + time,
    method: "get"
  }).then(res => {
    if (res.data !== versionJS) {
      window.location = '#/login';
      alert('Nueva versión disponible (' + res.data + '), la aplicación se reiniciará automáticamente.');
      window.location.reload();
    } else {
      // -------
    }
  }).catch(err => {
    // error
  });
}, 30000);
// ----------------------------------------------
// ----------------------------------------------

const theme = createTheme({
  shape: {
    borderRadius: 10
  },
  typography: {
    fontSize: 16,
    fontFamily: ["Urbanist", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif", '"Apple Color Emoji"', '"Segoe UI Emoji"', '"Segoe UI Symbol"'].join(",")
  },
  palette: {
    primary: {
      main: "#4c74e9"
    }
  }
});
function App() {
  const [logeado, setLogeado] = useState(() => {
    const sessionId = localStorage.getItem('arani_session_id');
    return { estado: Boolean(sessionId), token: sessionId || '' };
  });
  const previousToken = useRef(logeado.token);
  const set_logeado = useCallback(value => {
    setLogeado(previous => {
      const next = typeof value === 'function' ? value(previous) : value;
      if (!next?.estado || previousToken.current !== next.token) {
        sessionStorage.removeItem(DIDIT_SESSION_STORAGE_KEY);
        sessionStorage.removeItem(DIDIT_ERROR_STORAGE_KEY);
        localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
      }
      previousToken.current = next?.token || '';
      return next;
    });
  }, []);
  useEffect(() => {
    const handleSessionChange = event => {
      if (event.key === 'arani_session_id') {
        set_logeado({ estado: Boolean(event.newValue), token: event.newValue || '' });
      }
    };
    window.addEventListener('storage', handleSessionChange);
    return () => window.removeEventListener('storage', handleSessionChange);
  }, [set_logeado]);
  return <div className={"App"}>
            <AppContext.Provider value={{
      logeado,
      set_logeado,
      versionJS
    }}>
                <ThemeProvider theme={theme}>
                    <CssBaseline />
                    <HashRouter>
                      <DiditReturnRedirect />
                        <Routes>
                            <Route path="/login" element={<Login />} />
                            <Route path="/recuperarpass" element={<RecuperarPass />} />
                            <Route path="/recuperarpass/:data" element={<CambiarPass />} />
                            <Route path="/registro" element={<Registro />} />
                            <Route path="/" element={logeado.estado ? <Main /> : <Login />} />
                            <Route path="/perfil" element={logeado.estado ? <Perfil key={logeado.token} /> : <Login />} />
                            <Route path="/aplicar" element={logeado.estado ? <Aplicar /> : <Login />} />
                            <Route path="/aplicar2" element={logeado.estado ? <Aplicar2 /> : <Login />} />
                            <Route path="/plan" element={logeado.estado ? <Plan /> : <Login />} />
                            <Route path="/pagosdirectos" element={logeado.estado ? <PagosDirectos /> : <Login />} />
                            <Route path="/plan/:idprestamoparam" element={logeado.estado ? <Plan /> : <Login />} />
                            <Route path="/historial" element={logeado.estado ? <Historial /> : <Login />} />
                            <Route path="/validarmail/:token" element={<ValidarMail />} />
                            <Route path="*" element={<NoExiste />} />
                        </Routes>
                    </HashRouter>
                </ThemeProvider>
            </AppContext.Provider>
        </div>;
}
export default App;

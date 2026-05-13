import { createTheme } from '@mui/material/styles'

export const muiTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#004649',
      dark: '#003336',
      light: '#005f63',
    },
    secondary: {
      main: '#00416b',
    },
    background: {
      default: '#f8fafb',
      paper: '#ffffff',
    },
    text: {
      primary: '#191c1d',
      secondary: '#4c616c',
    },
    error: {
      main: '#ba1a1a',
    },
    success: {
      main: '#0b7f6c',
    },
  },
  shape: {
    borderRadius: 14,
  },
  typography: {
    fontFamily: '"Public Sans", sans-serif',
    h1: {
      fontFamily: '"Manrope", sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.04em',
    },
    h2: {
      fontFamily: '"Manrope", sans-serif',
      fontWeight: 800,
      letterSpacing: '-0.03em',
    },
    h3: {
      fontFamily: '"Manrope", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    button: {
      textTransform: 'none',
      fontWeight: 700,
    },
  },
  components: {
    MuiTextField: {
      defaultProps: {
        variant: 'standard',
        fullWidth: true,
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid rgba(64, 72, 74, 0.18)',
          backgroundColor: 'transparent',
          transition: 'background-color 180ms ease, border-color 180ms ease',
          '&:hover:not(.Mui-disabled, .Mui-error):before': {
            borderBottom: '1px solid rgba(64, 72, 74, 0.28)',
          },
          '&.Mui-focused': {
            backgroundColor: '#f2f4f5',
          },
        },
        input: {
          padding: '12px 8px',
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: {
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontSize: '0.7rem',
          fontWeight: 700,
          color: '#4c616c',
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: '#8ca0a7',
          padding: 0,
          marginRight: 8,
        },
      },
    },
  },
})

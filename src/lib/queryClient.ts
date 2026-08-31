import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
      // Sin esto, cada vez que la ventana recupera el foco (minimizar y
      // volver, cambiar de pestaña) se refetchean todas las queries activas
      // de golpe — se siente como una recarga completa de la pantalla.
      refetchOnWindowFocus: false,
    },
  },
});

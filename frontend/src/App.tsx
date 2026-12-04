import { RouterProvider } from 'react-router-dom'
import { AppProviders } from './app/providers/providers'
import { AppRouter } from './app/router'

function App() {
  return (
    <AppProviders>
      <RouterProvider router={AppRouter} />
    </AppProviders>
  )
}

export default App
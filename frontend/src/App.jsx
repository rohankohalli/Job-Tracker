import PageRoutes from "./PageRoutes"
import "./App.css"
import { Analytics } from "@vercel/analytics/react"

function App() {
  return (
    <>
      <Analytics />
      <PageRoutes />
      <button
        type="button"
        className="feedback-launcher"
        data-tally-open="e5eKE0"
        data-tally-width="350"
        data-tally-hide-title="1"
        data-tally-auto-close="5000"
        data-tally-form-events-forwarding="1"
        aria-label="Send feedback or report a problem"
        title="Send feedback or report a problem"
      >
        <img src="/feedback-icon.png" alt="" aria-hidden="true" />
      </button>
    </>
  )
}

export default App

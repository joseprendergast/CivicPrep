import { Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import CivicPrep from "./pages/civic-prep";
import { LocationProvider } from "./components/location-profile";
export default function App() {
  return (
    <Router
      hook={import.meta.env.BASE_URL === "/" ? undefined : useHashLocation}
    >
      <LocationProvider>
        <CivicPrep />
      </LocationProvider>
    </Router>
  );
}

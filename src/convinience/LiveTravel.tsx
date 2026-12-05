import { useState } from "react";
import type { ConfirmedMeetupView, ParticipantPrivateInput } from "./contract";

const destinations = {
  "venue-clarke-quay": { station: "Clarke Quay MRT Station", lat: 1.28861, lng: 103.84667 },
  "venue-plaza-sing": { station: "Dhoby Ghaut MRT Station", lat: 1.29944, lng: 103.845 },
};

export function LiveTravel({ travel, participants }: {
  travel: ConfirmedMeetupView;
  participants: ParticipantPrivateInput[];
}) {
  const destination = destinations[travel.venueId as keyof typeof destinations];
  const [mapError, setMapError] = useState(false);

  if (!destination) return null;
  const mapParams = new URLSearchParams({
    layerchosen: "default", latitude: String(destination.lat), longitude: String(destination.lng),
    zoom: "16", width: "512", height: "320", points: JSON.stringify([destination.lat, destination.lng]),
  });

  return (
    <div className="cv-live-sources">
      <h3 id="cv-real-map" tabIndex={-1}>Real map and directions</h3>
      <figure className="cv-travel-map">
        {mapError ? <p>OneMap preview is unavailable. Open the destination in Google Maps below.</p> : (
          <img src={`https://www.onemap.gov.sg/api/staticmap/getStaticImage?${mapParams}`}
            width={512} height={320} alt={`Street map around ${destination.station}`}
            onError={() => setMapError(true)} />
        )}
        <figcaption>Map around {destination.station} · Singapore Land Authority OneMap</figcaption>
      </figure>
      <ul className="cv-travel-arrivals" aria-label="Live travel links">
        <li><a href={`https://www.google.com/maps/search/?${new URLSearchParams({
          api: "1", query: destination.station + ", Singapore",
        })}`} target="_blank" rel="noopener noreferrer">Open destination map in Google Maps</a></li>
        {participants.map((person) => {
          const params = new URLSearchParams({ api: "1", origin: `${person.startingArea} MRT Station, Singapore`,
            destination: `${destination.station}, Singapore`, travelmode: "transit" });
          return <li key={person.id}><a href={`https://www.google.com/maps/dir/?${params}`} target="_blank" rel="noopener noreferrer">
            {person.name === "You" ? "Your" : `${person.name}’s`} transit directions in Google Maps
          </a></li>;
        })}
      </ul>
    </div>
  );
}

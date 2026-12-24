
"""Mixify MVP - generate personalized playlist previews."""

from artist_search import choose_artist
from playlist_generator import (
    search_artist_tracks,
    generate_balanced_playlist
)
from playlist_manager import export_playlist_preview
from spotify_client import create_spotify_client


def collect_artists(spotify):
    selected = []

    print("Enter artist names. Leave blank when you are done.")

    while True:
        name = input("Artist name: ").strip()

        if not name:
            break

        artist = choose_artist(spotify, name)

        if not artist:
            continue

        if any(
            existing["artist"].get("id") == artist.get("id")
            for existing in selected
        ):
            print("Artist already selected.")
            continue

        while True:
            raw = input(
                f"How many tracks do you want from {artist['name']}? "
            ).strip()

            if raw.isdigit() and int(raw) >= 1:
                quantity = int(raw)

                selected.append({
                    "artist": artist,
                    "quantity": quantity
                })

                print(f"Added: {artist['name']} ({quantity} tracks)")
                break

            print("Enter a positive whole number.")

    return selected


def main():
    print("=== Mixify ===")
    print("Your artists. Your mix. Your vibe.")

    spotify = create_spotify_client()

    artist_selections = collect_artists(spotify)

    if not artist_selections:
        print("No artists selected. Exiting.")
        return

    artist_track_lists = []

    print("\n=== SEARCHING TRACKS ===")

    for selection in artist_selections:
        artist = selection["artist"]
        quantity = selection["quantity"]

        print(f"\nSearching tracks for {artist['name']}...")

        tracks = search_artist_tracks(
            spotify,
            artist,
            limit=quantity
        )

        print(f"Found {len(tracks)} usable tracks.")

        if not tracks:
            print(
                f"Could not find tracks for {artist['name']}. "
                "Playlist generation cancelled."
            )
            return

        artist_track_lists.append(
            (artist, tracks, quantity)
        )

    print("\n=== GENERATING PLAYLIST ===")

    try:
        playlist = generate_balanced_playlist(
            artist_track_lists
        )

    except ValueError as error:
        print("\n=== PLAYLIST GENERATION ERROR ===")
        print(error)
        print("Please adjust the requested quantities and try again.")
        return

    if not playlist:
        print("No tracks could be selected.")
        return

    try:
        filename = export_playlist_preview(playlist)

    except OSError as error:
        print(f"Could not save playlist preview: {error}")
        return

    print("\n=== MIXIFY PREVIEW ===")

    selected_names = [
        item["artist"]["name"]
        for item in artist_selections
    ]

    print(f"Selected artists: {', '.join(selected_names)}")
    print(f"Tracks selected: {len(playlist)}")
    print(f"Preview saved to: {filename}")
    print("This MVP does not create or modify Spotify playlists yet.")

    for number, track in enumerate(playlist, start=1):
        artist_names = ", ".join(
            artist.get("name", "")
            for artist in track.get("artists", [])
        )

        print(
            f"{number:02d}. {track.get('name')} — {artist_names}"
        )


if __name__ == "__main__":
    main()

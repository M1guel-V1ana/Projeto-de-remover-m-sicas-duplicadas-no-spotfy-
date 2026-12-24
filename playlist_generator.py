
"""Track collection and personalized playlist generation."""

import random
import config


def search_artist_tracks(spotify, artist, limit=None):
    """
    Collect the available catalog of an artist.

    Searches albums, singles, compilations and appearances.
    Uses pagination and removes duplicate tracks by Spotify URI.

    The limit parameter is maintained for compatibility,
    but no longer limits catalog collection.
    """

    tracks = []
    seen_tracks = set()
    seen_albums = set()

    artist_id = artist.get("id")

    if not artist_id:
        raise ValueError("Invalid artist: missing Spotify ID.")

    album_offset = 0
    album_page_size = 10

    print(f"\nColetando catálogo completo de {artist['name']}...")

    while album_offset < 1000:

        albums_response = spotify.artist_albums(
            artist_id,
            album_type="album,single,compilation,appears_on",
            country=config.MARKET,
            limit=album_page_size,
            offset=album_offset,
        )

        albums = albums_response.get("items", [])
        total_albums = albums_response.get("total", 0)

        if not albums:
            break

        print(
            f"Página de lançamentos: "
            f"{album_offset // album_page_size + 1} | "
            f"Recebidos: {len(albums)} | "
            f"Total informado: {total_albums}"
        )

        for album in albums:

            album_id = album.get("id")

            if not album_id or album_id in seen_albums:
                continue

            seen_albums.add(album_id)

            print(f"Analisando: {album.get('name')}")

            track_offset = 0
            track_page_size = 50

            while True:

                album_tracks = spotify.album_tracks(
                    album_id,
                    limit=track_page_size,
                    offset=track_offset,
                    market=config.MARKET,
                )

                items = album_tracks.get("items", [])
                total_tracks = album_tracks.get("total", 0)

                if not items:
                    break

                for track in items:

                    uri = track.get("uri")

                    belongs_to_artist = any(
                        credited.get("id") == artist_id
                        for credited in track.get("artists", [])
                    )

                    if (
                        uri
                        and uri not in seen_tracks
                        and belongs_to_artist
                    ):
                        tracks.append(track)
                        seen_tracks.add(uri)

                track_offset += len(items)

                if (
                    track_offset >= total_tracks
                    or len(items) < track_page_size
                ):
                    break

        album_offset += len(albums)

        if (
            album_offset >= total_albums
            or len(albums) < album_page_size
        ):
            break

    print(
        f"\nCatálogo coletado: {artist['name']} | "
        f"Faixas únicas: {len(tracks)}"
    )

    return tracks


def generate_balanced_playlist(artist_track_lists):
    """
    Generate a playlist respecting each artist's requested quantity.

    artist_track_lists format:
    [(artist, tracks, requested_quantity), ...]
    """

    pools = []
    seen = set()

    for artist, tracks, quantity in artist_track_lists:

        pool = []

        for track in tracks:

            uri = track.get("uri")

            if uri and uri not in seen:
                pool.append(track)
                seen.add(uri)

        random.shuffle(pool)

        if len(pool) < quantity:
            raise ValueError(
                f"Not enough unique tracks for {artist['name']}. "
                f"Requested: {quantity}. Available: {len(pool)}."
            )

        pools.append({
            "artist": artist,
            "tracks": pool,
            "quantity": quantity,
            "index": 0,
        })

    selected = []

    # Distribute tracks in round-robin order.
    while True:

        added = False

        for pool in pools:

            if pool["index"] < pool["quantity"]:

                selected.append(
                    pool["tracks"][pool["index"]]
                )

                pool["index"] += 1
                added = True

        if not added:
            break

    return selected


from spotify_client import create_spotify_client
from artist_search import choose_artist
from playlist_generator import (
    search_artist_tracks,
    generate_balanced_playlist
)


def main():
    print("=== TESTE MULTIARTISTAS DO MIXIFY ===")

    spotify = create_spotify_client()
    artist_track_lists = []
    selected_ids = set()

    while True:
        name = input(
            "\nDigite o nome do artista (Enter para finalizar): "
        ).strip()

        if not name:
            break

        artist = choose_artist(spotify, name)

        if not artist:
            print("Artista não encontrado.")
            continue

        if artist["id"] in selected_ids:
            print("Esse artista já foi selecionado.")
            continue

        while True:
            raw = input(
                f"Quantas músicas deseja de {artist['name']}? "
            ).strip()

            if raw.isdigit() and int(raw) >= 1:
                quantity = int(raw)
                break

            print("Digite uma quantidade válida.")

        print(f"\nBuscando músicas de {artist['name']}...")

        tracks = search_artist_tracks(
            spotify,
            artist,
            limit=quantity
        )

        print(f"Músicas encontradas: {len(tracks)}")

        if len(tracks) < quantity:
            print("Quantidade insuficiente. Teste cancelado.")
            return

        artist_track_lists.append(
            (artist, tracks, quantity)
        )

        selected_ids.add(artist["id"])

    if not artist_track_lists:
        print("Nenhum artista selecionado.")
        return

    print("\n=== GERANDO PLAYLIST ===")

    try:
        playlist = generate_balanced_playlist(
            artist_track_lists
        )
    except ValueError as error:
        print(f"Erro: {error}")
        return

    unique_uris = {
        track["uri"] for track in playlist
    }

    print("\n=== RESULTADO DO TESTE ===")

    for artist, tracks, quantity in artist_track_lists:
        print(
            f"{artist['name']}: "
            f"{len(tracks)} músicas coletadas | "
            f"{quantity} solicitadas"
        )

    print(f"\nTotal de músicas: {len(playlist)}")
    print(f"URIs únicas: {len(unique_uris)}")

    if len(playlist) == len(unique_uris):
        print("Teste aprovado! Não existem URIs duplicadas.")
    else:
        print("Foram encontradas duplicatas.")


if __name__ == "__main__":
    main()

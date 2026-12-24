
import os
import json
from collections import defaultdict

import spotipy
from dotenv import load_dotenv
from spotipy.oauth2 import SpotifyOAuth


load_dotenv()

CLIENT_ID = os.getenv("SPOTIFY_CLIENT_ID")
CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET")

REDIRECT_URI = "http://127.0.0.1:8888/callback"

SCOPE = (
    "playlist-read-private "
    "playlist-read-collaborative "
    "playlist-modify-private "
    "playlist-modify-public"
)


def criar_cliente_spotify():
    if not CLIENT_ID or not CLIENT_SECRET:
        raise RuntimeError(
            "Credenciais ausentes. Verifique o arquivo .env"
        )

    return spotipy.Spotify(
        auth_manager=SpotifyOAuth(
            client_id=CLIENT_ID,
            client_secret=CLIENT_SECRET,
            redirect_uri=REDIRECT_URI,
            scope=SCOPE,
        )
    )


def obter_id_playlist(link):
    return link.split("/")[-1].split("?")[0]


def obter_musicas(spotify, playlist_id):
    musicas = []

    resultado = spotify.playlist_items(
        playlist_id,
        limit=100
    )

    while resultado:
        musicas.extend(resultado.get("items", []))

        if resultado.get("next"):
            resultado = spotify.next(resultado)
        else:
            break

    return musicas


def preparar_playlist_limpa(musicas):
    uris_mantidas = []
    ocorrencias = defaultdict(list)

    for indice, item in enumerate(musicas):
        faixa = item.get("item")

        if not faixa:
            continue

        uri = faixa.get("uri")

        if not uri:
            continue

        artistas = ", ".join(
            artista.get("name", "")
            for artista in faixa.get("artists", [])
        )

        dados_faixa = {
            "posicao_original": indice + 1,
            "nome": faixa.get("name"),
            "artistas": artistas,
            "uri": uri,
        }

        ocorrencias[uri].append(dados_faixa)

        # Mantém somente a primeira ocorrência.
        if len(ocorrencias[uri]) == 1:
            uris_mantidas.append(uri)

    duplicatas = {
        uri: itens
        for uri, itens in ocorrencias.items()
        if len(itens) > 1
    }

    total_extras = sum(
        len(itens) - 1
        for itens in duplicatas.values()
    )

    return uris_mantidas, duplicatas, total_extras


def exportar_resultados(uris_mantidas, duplicatas):
    with open(
        "playlist_limpa.json",
        "w",
        encoding="utf-8"
    ) as arquivo:
        json.dump(
            uris_mantidas,
            arquivo,
            ensure_ascii=False,
            indent=4
        )

    relatorio = []

    for uri, itens in duplicatas.items():
        relatorio.append({
            "musica": itens[0]["nome"],
            "artistas": itens[0]["artistas"],
            "uri": uri,
            "ocorrencias": len(itens),
            "copias_extras": len(itens) - 1,
            "posicoes": [
                item["posicao_original"]
                for item in itens
            ]
        })

    with open(
        "relatorio_duplicatas.json",
        "w",
        encoding="utf-8"
    ) as arquivo:
        json.dump(
            relatorio,
            arquivo,
            ensure_ascii=False,
            indent=4
        )

    print("\nArquivos gerados:")
    print("- playlist_limpa.json")
    print("- relatorio_duplicatas.json")


def main():
    print("Conectando ao Spotify...")

    spotify = criar_cliente_spotify()

    print("Conexão realizada com sucesso!")

    link = input(
        "\nCole o link da playlist: "
    ).strip()

    playlist_id = obter_id_playlist(link)

    print("\nBuscando músicas na playlist...")

    musicas = obter_musicas(
        spotify,
        playlist_id
    )

    print(
        f"Total de itens encontrados: {len(musicas)}"
    )

    uris_mantidas, duplicatas, total_extras = (
        preparar_playlist_limpa(musicas)
    )

    print("\n=== RESULTADO DA LIMPEZA ===")
    print(f"Playlist original: {len(musicas)}")
    print(f"Músicas únicas: {len(uris_mantidas)}")
    print(f"Grupos duplicados: {len(duplicatas)}")
    print(f"Cópias extras: {total_extras}")

    exportar_resultados(
        uris_mantidas,
        duplicatas
    )

    print("\nPlaylist original preservada.")
    print("Nenhuma música foi removida do Spotify.")


if __name__ == "__main__":
    main()

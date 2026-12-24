import json
import time
from pathlib import Path

import spotipy
from dotenv import load_dotenv
from spotipy.oauth2 import SpotifyOAuth
import os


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

TAMANHO_LOTE = 100
INTERVALO_LOTE = 2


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


def carregar_playlist_limpa():
    caminho = Path("playlist_limpa.json")

    if not caminho.exists():
        raise FileNotFoundError(
            "playlist_limpa.json não foi encontrado."
        )

    with open(caminho, "r", encoding="utf-8") as arquivo:
        uris = json.load(arquivo)

    if not isinstance(uris, list) or not uris:
        raise ValueError(
            "O arquivo JSON está vazio ou inválido."
        )

    if len(uris) != len(set(uris)):
        raise ValueError(
            "O JSON contém URIs duplicadas."
        )

    return uris


def criar_nova_playlist(spotify, nome):
    resposta = spotify._post(
        "me/playlists",
        payload={
            "name": nome,
            "description": (
                "Playlist recriada automaticamente, "
                "sem músicas duplicadas."
            ),
            "public": False,
            "collaborative": False,
        }
    )

    return resposta


def adicionar_musicas(spotify, playlist_id, uris):
    total_adicionadas = 0

    lotes = [
        uris[inicio:inicio + TAMANHO_LOTE]
        for inicio in range(0, len(uris), TAMANHO_LOTE)
    ]

    for numero, lote in enumerate(lotes, start=1):
        print(
            f"\nEnviando lote {numero}/{len(lotes)} "
            f"({len(lote)} músicas)..."
        )

        spotify._post(
            f"playlists/{playlist_id}/items",
            payload={
                "uris": lote
            }
        )

        total_adicionadas += len(lote)

        print(
            f"Lote concluído! "
            f"Total enviado: {total_adicionadas}"
        )

        if numero < len(lotes):
            time.sleep(INTERVALO_LOTE)

    return total_adicionadas


def verificar_playlist(spotify, playlist_id):
    resultado = spotify._get(
        f"playlists/{playlist_id}/items",
        limit=100,
        offset=0
    )

    itens = []

    while resultado:
        itens.extend(resultado.get("items", []))

        if resultado.get("next"):
            resultado = spotify.next(resultado)
        else:
            break

    return len(itens)


def main():
    print("=== CRIAR PLAYLIST LIMPA ===")

    uris = carregar_playlist_limpa()

    print(f"\nMúsicas preparadas: {len(uris)}")

    nome = input(
        "\nNome da nova playlist: "
    ).strip()

    if not nome:
        print("Nome inválido. Operação cancelada.")
        return

    print("\nResumo:")
    print(f"Nome: {nome}")
    print(f"Músicas: {len(uris)}")
    print("Visibilidade: Privada")
    print("Playlist original: Não será alterada")

    confirmacao = input(
        "\nDigite CRIAR para continuar: "
    ).strip()

    if confirmacao != "CRIAR":
        print("\nOperação cancelada.")
        return

    print("\nConectando ao Spotify...")

    spotify = criar_cliente_spotify()

    print("Conexão realizada!")

    print("\nCriando playlist...")

    nova_playlist = criar_nova_playlist(
        spotify,
        nome
    )

    playlist_id = nova_playlist["id"]

    link = nova_playlist.get(
        "external_urls", {}
    ).get("spotify")

    print("\nPlaylist criada com sucesso!")
    print(f"ID: {playlist_id}")

    if link:
        print(f"Link: {link}")

    print("\nIniciando envio das músicas...")

    total = adicionar_musicas(
        spotify,
        playlist_id,
        uris
    )

    print("\nVerificando playlist no Spotify...")

    quantidade_final = verificar_playlist(
        spotify,
        playlist_id
    )

    print("\n=== RESULTADO FINAL ===")
    print(f"Total enviado: {total}")
    print(f"Total encontrado: {quantidade_final}")

    if quantidade_final == len(uris):
        print("\nSUCESSO! Playlist validada.")
    else:
        print(
            "\nATENÇÃO: A quantidade encontrada "
            "não corresponde à esperada."
        )

    if link:
        print(f"\nSua nova playlist: {link}")

    print("\nPlaylist original permanece intacta.")


if __name__ == "__main__":
    main()

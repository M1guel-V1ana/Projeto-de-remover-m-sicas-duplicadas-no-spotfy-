import os

import spotipy
from dotenv import load_dotenv
from spotipy.oauth2 import SpotifyOAuth


# Carrega as credenciais do arquivo .env
load_dotenv()

CLIENT_ID = os.getenv("SPOTIFY_CLIENT_ID")
CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET")

REDIRECT_URI = "http://127.0.0.1:8888/callback"

SCOPE = "user-read-private"


def conectar_spotify():
    autenticacao = SpotifyOAuth(
        client_id=CLIENT_ID,
        client_secret=CLIENT_SECRET,
        redirect_uri=REDIRECT_URI,
        scope=SCOPE,
    )

    spotify = spotipy.Spotify(
        auth_manager=autenticacao
    )

    return spotify


def main():
    print("Conectando ao Spotify...")

    spotify = conectar_spotify()

    usuario = spotify.current_user()

    print("\nConexão realizada com sucesso!")
    print(f"Usuário autenticado: {usuario['display_name']}")


if __name__ == "__main__":
    main()
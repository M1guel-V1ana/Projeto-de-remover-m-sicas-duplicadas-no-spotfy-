from collections import Counter

from playlist_generator import generate_balanced_playlist


def criar_faixas(artista, quantidade):
    return [
        {
            "uri": f"spotify:track:{artista['id']}_{i}",
            "name": f"Música {i + 1}",
            "artists": [artista]
        }
        for i in range(quantidade)
    ]


def testar_gerador():
    matue = {"id": "1", "name": "Matuê"}
    veigh = {"id": "2", "name": "Veigh"}
    teto = {"id": "3", "name": "Teto"}

    artistas = [
        (matue, criar_faixas(matue, 30), 20),
        (veigh, criar_faixas(veigh, 20), 10),
        (teto, criar_faixas(teto, 10), 1),
    ]

    playlist = generate_balanced_playlist(artistas)

    uris = [faixa["uri"] for faixa in playlist]

    contagem = Counter(
        faixa["artists"][0]["name"]
        for faixa in playlist
    )

    assert len(playlist) == 31
    assert len(uris) == len(set(uris))
    assert contagem["Matuê"] == 20
    assert contagem["Veigh"] == 10
    assert contagem["Teto"] == 1

    assert [
        faixa["artists"][0]["name"]
        for faixa in playlist[:3]
    ] == ["Matuê", "Veigh", "Teto"]

    print("=== TESTE DO GERADOR ===")

    for artista, quantidade in contagem.items():
        print(f"{artista}: {quantidade} músicas")

    print(f"\nTotal: {len(playlist)} músicas")
    print("Sem URIs duplicadas.")
    print("Distribuição correta.")
    print("Teste aprovado!")


def testar_quantidade_insuficiente():
    artista = {"id": "4", "name": "Djavan"}

    try:
        generate_balanced_playlist([
            (artista, criar_faixas(artista, 2), 5)
        ])

    except ValueError:
        print("\nTeste de quantidade insuficiente aprovado!")

    else:
        raise AssertionError(
            "O gerador deveria retornar um erro."
        )


if __name__ == "__main__":
    testar_gerador()
    testar_quantidade_insuficiente()
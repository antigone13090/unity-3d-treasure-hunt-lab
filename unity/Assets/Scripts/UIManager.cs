using UnityEngine;

public class UIManager : MonoBehaviour
{
    void OnGUI()
    {
        var game = GameManager.Instance;
        if (game == null) return;
        GUILayout.BeginArea(new Rect(12, 12, 320, 220), GUI.skin.box);
        GUILayout.Label("Pièces : " + game.Coins + "/" + game.requiredCoins);
        GUILayout.Label("Portes : " + game.Doors + "/" + game.requiredDoors);
        GUILayout.Label("Temps : " + Mathf.CeilToInt(game.seconds) + " s");
        GUILayout.Label(game.Won ? "Trésor découvert !" : game.Finished ? "Temps écoulé" : game.Message ?? "");
        if (game.Finished && GUILayout.Button("Recommencer")) game.Restart();
        GUILayout.EndArea();
    }
}

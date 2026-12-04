using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }
    public int requiredCoins = 3;
    public int requiredDoors = 1;
    public float seconds = 90f;
    public int Coins { get; private set; }
    public int Doors { get; private set; }
    public bool Won { get; private set; }
    public bool Finished { get { return Won || seconds <= 0f; } }
    public string Message { get; set; }
    private readonly HashSet<string> keys = new HashSet<string>();

    void Awake() { Instance = this; }
    void OnDestroy() { if (Instance == this) Instance = null; }
    void Update() { if (!Finished) seconds = Mathf.Max(0f, seconds - Time.deltaTime); }
    public void AddCoin() { if (!Finished) Coins++; }
    public void AddKey(string id) { if (!Finished) keys.Add(id); }
    public bool HasKey(string id) { return keys.Contains(id); }
    public void OpenDoor() { if (!Finished) Doors++; }
    public void TryWin()
    {
        if (Finished) return;
        Won = Coins >= requiredCoins && Doors >= requiredDoors;
        Message = Won ? "Trésor découvert !" : "Il manque des pièces ou des portes ouvertes.";
    }
    public void Restart() { SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex); }
}

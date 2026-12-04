using UnityEngine;

public class Door : MonoBehaviour
{
    public string id = "ambre";
    void OnTriggerEnter(Collider other)
    {
        var manager = GameManager.Instance;
        if (manager == null || manager.Finished || other.GetComponent<PlayerController>() == null) return;
        if (!manager.HasKey(id)) { manager.Message = "Clé requise : " + id; return; }
        manager.OpenDoor();
        manager.Message = "Porte ouverte.";
        gameObject.SetActive(false);
    }
}

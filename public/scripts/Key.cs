using UnityEngine;

public class Key : MonoBehaviour
{
    public string id = "ambre";
    void OnTriggerEnter(Collider other)
    {
        var manager = GameManager.Instance;
        if (manager == null || manager.Finished || other.GetComponent<PlayerController>() == null) return;
        manager.AddKey(id);
        gameObject.SetActive(false);
    }
}
